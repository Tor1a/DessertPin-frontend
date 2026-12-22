import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { fetchAreaMenu, fetchHome, fetchMenuPlaces, fetchPublicMenu, fetchPublicMenus, searchMenus } from './spring';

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

  it('fetchPublicMenus: status를 주면 쿼리로 붙인다', async () => {
    fetchMock.mockResolvedValue(json([]));
    await fetchPublicMenus('TRENDING');
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://localhost:8081/api/public/menus?status=TRENDING');
  });

  it('fetchPublicMenus: status가 없으면 쿼리가 없다', async () => {
    fetchMock.mockResolvedValue(json([]));
    await fetchPublicMenus();
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://localhost:8081/api/public/menus');
  });

  it.each(['..', '.', 'Du_jjon', 'a/b', 'a'.repeat(61)])(
    'fetchPublicMenu: 잘못된 slug(%s)는 Spring을 부르지 않고 null',
    async (slug) => {
      await expect(fetchPublicMenu(slug)).resolves.toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('fetchPublicMenu: 올바른 slug는 Spring을 부른다', async () => {
    fetchMock.mockResolvedValue(json({ slug: 'dujjonku', name: 'n', status: 'TRENDING' }));
    await fetchPublicMenu('dujjonku');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  const calls = [
    ['fetchHome', () => fetchHome(), '/api/public/home'],
    ['fetchMenuPlaces', () => fetchMenuPlaces('dujjonku'), '/api/public/menus/dujjonku/places'],
    ['fetchAreaMenu', () => fetchAreaMenu('seongsu', 'dujjonku'), '/api/public/areas/seongsu/menus/dujjonku'],
    ['searchMenus', () => searchMenus('abc'), '/api/public/search?q=abc'],
  ] as const;

  it.each(calls)('%s: 200이면 본문을 돌려준다', async (_name, call, path) => {
    fetchMock.mockResolvedValue(json({ marker: 1 }));
    await expect(call()).resolves.toEqual({ marker: 1 });
    expect(String(fetchMock.mock.calls[0][0])).toBe(`http://localhost:8081${path}`);
  });

  it.each(calls)('%s: 500이면 throw한다', async (_name, call) => {
    fetchMock.mockResolvedValue(json({}, 500));
    await expect(call()).rejects.toThrow('HTTP 500');
  });

  it.each(calls)('%s: 연결 실패면 throw한다', async (_name, call) => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    await expect(call()).rejects.toThrow('fetch failed');
  });

  it('fetchMenuPlaces·fetchAreaMenu: 404면 null', async () => {
    fetchMock.mockImplementation(async () => json({}, 404));
    await expect(fetchMenuPlaces('nope')).resolves.toBeNull();
    await expect(fetchAreaMenu('seongsu', 'nope')).resolves.toBeNull();
  });

  it.each([
    ['Bad_Slug', 'x'],
    ['x', 'Bad_Slug'],
    ['a'.repeat(61), 'x'],
  ])('fetchAreaMenu: 잘못된 slug(%s, %s)는 Spring을 부르지 않고 null', async (area, menu) => {
    await expect(fetchAreaMenu(area, menu)).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fetchMenuPlaces: 잘못된 slug는 Spring을 부르지 않고 null', async () => {
    await expect(fetchMenuPlaces('..')).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('searchMenus: 검색어를 인코딩하고 캐시하지 않는다', async () => {
    fetchMock.mockResolvedValue(json({ query: '두 쫀', results: [] }));
    await searchMenus('두 쫀');
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8081/api/public/search?q=%EB%91%90%20%EC%AB%80', {
      cache: 'no-store',
    });
  });
});
