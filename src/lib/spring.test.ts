import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { fetchPublicMenu, fetchPublicMenus } from './spring';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('spring 공개 API 호출', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('SPRING_ORIGIN', 'http://localhost:8081');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('fetchPublicMenus: 500이면 throw한다', async () => {
    fetchMock.mockResolvedValue(json({ code: 'X', message: 'x' }, 500));
    await expect(fetchPublicMenus()).rejects.toThrow();
  });

  it('fetchPublicMenus: 연결 실패면 throw한다', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    await expect(fetchPublicMenus()).rejects.toThrow();
  });

  it('fetchPublicMenus: 200이면 목록을 돌려준다', async () => {
    const menus = [{ slug: 'dujjonku', name: '두쫀쿠', status: 'TRENDING' }];
    fetchMock.mockResolvedValue(json(menus));
    await expect(fetchPublicMenus()).resolves.toEqual(menus);
  });

  it('fetchPublicMenu: 404면 null', async () => {
    fetchMock.mockResolvedValue(json({ code: 'MENU_NOT_FOUND', message: 'x' }, 404));
    await expect(fetchPublicMenu('nope')).resolves.toBeNull();
  });

  it('fetchPublicMenu: 500이면 throw한다', async () => {
    fetchMock.mockResolvedValue(json({}, 500));
    await expect(fetchPublicMenu('dujjonku')).rejects.toThrow();
  });

  it('fetchPublicMenu: 연결 실패면 throw한다', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    await expect(fetchPublicMenu('dujjonku')).rejects.toThrow();
  });

  it('SPRING_ORIGIN으로 요청한다', async () => {
    fetchMock.mockResolvedValue(json([]));
    await fetchPublicMenus();
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://localhost:8081/api/public/menus');

    fetchMock.mockResolvedValue(json({ slug: 'a-b', name: 'n', status: 'TRENDING' }));
    await fetchPublicMenu('a-b');
    expect(String(fetchMock.mock.calls[1][0])).toBe('http://localhost:8081/api/public/menus/a-b');
  });

  it('SPRING_ORIGIN이 다르면 그 주소로 요청한다', async () => {
    vi.stubEnv('SPRING_ORIGIN', 'http://spring.internal:9000');
    fetchMock.mockResolvedValue(json([]));
    await fetchPublicMenus();
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://spring.internal:9000/api/public/menus');
  });
});
