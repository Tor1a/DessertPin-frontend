import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from 'next/cache';
import { POST } from './route';

function req(body: unknown, secret?: string, raw = false) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (secret !== undefined) headers['x-revalidate-secret'] = secret;
  return new Request('http://localhost:3000/internal/revalidate', {
    method: 'POST',
    headers,
    body: raw ? (body as string) : JSON.stringify(body),
  });
}

describe('POST /internal/revalidate', () => {
  beforeEach(() => {
    vi.mocked(revalidatePath).mockClear();
    vi.stubEnv('REVALIDATE_SECRET', 'right');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('비밀키가 없거나 틀리면 401이고 revalidatePath를 부르지 않는다', async () => {
    const missing = await POST(req({ paths: ['/'] }));
    const wrong = await POST(req({ paths: ['/'] }, 'wrong'));
    const longer = await POST(req({ paths: ['/'] }, 'right-but-longer'));
    expect(missing.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(longer.status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    ['빈 객체', {}],
    ['빈 배열', { paths: [] }],
    ['/로 시작하지 않음', { paths: ['menus'] }],
    ['배열이 아님', { paths: 'x' }],
    ['문자열이 아닌 원소', { paths: ['/', 1] }],
    ['50개 초과', { paths: Array.from({ length: 51 }, (_, i) => `/p${i}`) }],
  ])('paths가 올바르지 않으면 400: %s', async (_name, body) => {
    const res = await POST(req(body, 'right'));
    expect(res.status).toBe(400);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('본문이 JSON이 아니면 400', async () => {
    const res = await POST(req('not json', 'right', true));
    expect(res.status).toBe(400);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('통과하면 경로마다 revalidatePath를 부르고 200', async () => {
    const res = await POST(req({ paths: ['/', '/menus/dujjonku'] }, 'right'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ revalidated: ['/', '/menus/dujjonku'] });
    expect(revalidatePath).toHaveBeenCalledTimes(2);
    expect(revalidatePath).toHaveBeenCalledWith('/');
    expect(revalidatePath).toHaveBeenCalledWith('/menus/dujjonku');
  });

  it('REVALIDATE_SECRET이 설정되지 않았으면 어떤 요청도 401', async () => {
    vi.stubEnv('REVALIDATE_SECRET', '');
    const emptyHeader = await POST(req({ paths: ['/'] }, ''));
    const noHeader = await POST(req({ paths: ['/'] }));
    expect(emptyHeader.status).toBe(401);
    expect(noHeader.status).toBe(401);

    vi.unstubAllEnvs();
    delete process.env.REVALIDATE_SECRET;
    const unset = await POST(req({ paths: ['/'] }, ''));
    expect(unset.status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
