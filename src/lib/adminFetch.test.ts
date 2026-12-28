// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminApiError, adminFetch } from './adminFetch';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const noContent = () => new Response(null, { status: 204 });

function clearCookie() {
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
}

describe('adminFetch', () => {
  const fetchMock = vi.fn();
  const assign = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    assign.mockReset();
    clearCookie();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { assign } });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    clearCookie();
  });

  it('GET은 CSRF 헤더 없이 보낸다', async () => {
    fetchMock.mockResolvedValue(json([]));
    await adminFetch('/api/admin/menus');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/admin/menus');
    expect(init.credentials).toBe('same-origin');
    expect(new Headers(init.headers).has('X-XSRF-TOKEN')).toBe(false);
  });

  it('POST 전에 쿠키가 없으면 /api/admin/csrf를 먼저 부른다', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url === '/api/admin/csrf') {
        document.cookie = 'XSRF-TOKEN=abc; path=/';
        return noContent();
      }
      return json({ id: 1 }, 201);
    });
    await adminFetch('/api/admin/menus', { method: 'POST', body: { name: 'a', slug: 'a' } });
    expect(fetchMock.mock.calls.map((c) => c[0])).toEqual(['/api/admin/csrf', '/api/admin/menus']);
  });

  it('POST에 쿠키 값을 X-XSRF-TOKEN 헤더로 넣는다', async () => {
    document.cookie = 'XSRF-TOKEN=tok%3D1; path=/';
    fetchMock.mockResolvedValue(json({ id: 1 }, 201));
    await adminFetch('/api/admin/menus', { method: 'POST', body: { name: 'a', slug: 'a' } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init.headers).get('X-XSRF-TOKEN')).toBe('tok=1');
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ name: 'a', slug: 'a' }));
  });

  it('FormData 본문은 Content-Type을 붙이지 않고 그대로 보낸다', async () => {
    document.cookie = 'XSRF-TOKEN=abc; path=/';
    fetchMock.mockResolvedValue(noContent());
    const form = new FormData();
    form.set('credit', '가게');
    await adminFetch('/api/admin/menus/1/photo', { method: 'PUT', body: form });
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init.headers).has('Content-Type')).toBe(false);
    expect(new Headers(init.headers).get('X-XSRF-TOKEN')).toBe('abc');
    expect(init.body).toBe(form);
  });

  it('401이면 /admin/login으로 이동하고 AdminApiError(401)를 던진다', async () => {
    fetchMock.mockResolvedValue(json({ code: 'UNAUTHENTICATED', message: '로그인이 필요합니다' }, 401));
    const err = (await adminFetch('/api/admin/menus').catch((e) => e)) as AdminApiError;
    expect(err).toBeInstanceOf(AdminApiError);
    expect(err.status).toBe(401);
    expect(assign).toHaveBeenCalledWith('/admin/login');
  });

  it('로그인 요청의 401은 이동하지 않고 AdminApiError(BAD_CREDENTIALS)를 던진다', async () => {
    document.cookie = 'XSRF-TOKEN=abc; path=/';
    fetchMock.mockResolvedValue(json({ code: 'BAD_CREDENTIALS', message: '맞지 않습니다' }, 401));
    const err = (await adminFetch('/api/admin/login', {
      method: 'POST',
      body: { username: 'a', password: 'b' },
    }).catch((e) => e)) as AdminApiError;
    expect(err).toBeInstanceOf(AdminApiError);
    expect(err.code).toBe('BAD_CREDENTIALS');
    expect(assign).not.toHaveBeenCalled();
  });

  it('409면 본문의 code와 message를 담아 던진다', async () => {
    document.cookie = 'XSRF-TOKEN=abc; path=/';
    fetchMock.mockResolvedValue(json({ code: 'DUPLICATE_MENU', message: '이미 있는 메뉴입니다' }, 409));
    const err = (await adminFetch('/api/admin/menus', { method: 'POST', body: {} }).catch((e) => e)) as AdminApiError;
    expect(err).toBeInstanceOf(AdminApiError);
    expect(err.status).toBe(409);
    expect(err.code).toBe('DUPLICATE_MENU');
    expect(err.message).toBe('이미 있는 메뉴입니다');
  });

  it('204면 undefined를 돌려준다', async () => {
    fetchMock.mockResolvedValue(noContent());
    await expect(adminFetch('/api/admin/me')).resolves.toBeUndefined();
  });

  it('202에 본문이 비어 있어도 던지지 않는다', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 202 }));
    await expect(adminFetch('/api/admin/discoveries/run', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('JSON이 아닌 오류 본문도 UNKNOWN 코드의 AdminApiError로 던진다', async () => {
    fetchMock.mockResolvedValue(new Response('Bad Gateway', { status: 502 }));
    const err = (await adminFetch('/api/admin/menus').catch((e) => e)) as AdminApiError;
    expect(err).toBeInstanceOf(AdminApiError);
    expect(err.status).toBe(502);
    expect(err.code).toBe('UNKNOWN');
  });

  it('로그인 성공 뒤 CSRF 토큰을 다시 받는다', async () => {
    document.cookie = 'XSRF-TOKEN=old; path=/';
    fetchMock.mockImplementation(async (url: string) => {
      if (url === '/api/admin/login') {
        clearCookie();
        return noContent();
      }
      if (url === '/api/admin/csrf') {
        document.cookie = 'XSRF-TOKEN=new; path=/';
      }
      return noContent();
    });
    await adminFetch('/api/admin/login', { method: 'POST', body: { username: 'a', password: 'b' } });
    expect(fetchMock.mock.calls.map((c) => c[0])).toEqual(['/api/admin/login', '/api/admin/csrf']);
    expect(document.cookie).toContain('XSRF-TOKEN=new');
  });
});
