import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchUpdates, slugKey, syncUpdates, updateLine, updatesHeadline, type UpdatesResponse } from './updates';

const fav = (slug: string) => ({ slug, name: slug });

const response: UpdatesResponse = {
  areas: [fav('yeonnam')],
  menus: [fav('cookie')],
  since: '2026-12-26T03:00:00Z',
  items: [],
  total: 0,
};

const ok = (body: unknown) => vi.fn(async (url: string, init?: RequestInit) => {
  void url;
  void init;
  return new Response(JSON.stringify(body));
});

afterEach(() => vi.unstubAllGlobals());

describe('updatesHeadline', () => {
  it('headlineWithNew', () => {
    // UTC로는 12월 25일이지만 한국 날짜는 26일이다
    expect(updatesHeadline('2026-12-25T15:30:00Z', 3)).toBe('지난 방문(12월 26일) 이후 새 판매처 3곳');
  });

  it('headlineNoNew', () => {
    expect(updatesHeadline('2026-12-26T03:00:00Z', 0)).toBe('지난 방문 이후 새 판매처가 없어요');
  });

  it('headlineFirstVisitNull', () => {
    expect(updatesHeadline(null, 0)).toBeNull();
  });
});

it('lineText', () => {
  const item = {
    areaSlug: 'yeonnam',
    areaName: '연남동',
    menuSlug: 'cookie',
    menuName: '두바이쫀득쿠키',
    storeCount: 2,
    latestAt: '2026-12-28T00:00:00Z',
  };
  expect(updateLine(item)).toBe('연남동 · 두바이쫀득쿠키 · 2곳 새로');
});

describe('slugKey', () => {
  it('순서만 바뀌면 같은 키', () => {
    expect(slugKey([fav('b'), fav('a')])).toBe('a,b');
    expect(slugKey([fav('a'), fav('b')])).toBe('a,b');
  });

  it('원래 목록은 그대로 두고, 비었으면 빈 문자열', () => {
    const list = [fav('b'), fav('a')];
    slugKey(list);
    expect(list).toEqual([fav('b'), fav('a')]);
    expect(slugKey([])).toBe('');
  });
});

describe('fetchUpdates', () => {
  it('fetchBuildsQuery', async () => {
    const fetch = ok(response);
    vi.stubGlobal('fetch', fetch);
    expect(await fetchUpdates(['a', 'b'], ['x', 'y'], '2026-12-26T03:00:00Z')).toEqual(response);
    await fetchUpdates(['a'], [], null);
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      '/api/public/updates?areas=a,b&menus=x,y&since=2026-12-26T03%3A00%3A00Z',
      '/api/public/updates?areas=a',
    ]);
    expect(fetch.mock.calls[0][1]).toEqual({ cache: 'no-store' });
  });

  it.each([
    ['네트워크 오류', () => Promise.reject(new TypeError('offline'))],
    ['500', async () => new Response('{}', { status: 500 })],
    ['JSON 아님', async () => new Response('<html>')],
    ['목록이 빠진 응답', async () => new Response('{}')],
  ])('%s이면 null', async (_, impl) => {
    vi.stubGlobal('fetch', vi.fn(impl));
    expect(await fetchUpdates(['a'], [], null)).toBeNull();
  });
});

describe('syncUpdates', () => {
  const current = (areas: string[], menus: string[]) => () => ({ areas: areas.map(fav), menus: menus.map(fav) });

  it('updatesFailureKeepsFavorites', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })));
    const prune = vi.fn();
    expect(await syncUpdates(['yeonnam'], ['cookie'], null, current(['yeonnam'], ['cookie']), prune)).toBeNull();
    expect(prune).not.toHaveBeenCalled();
  });

  it('요청한 목록이 그대로면 응답으로 정리한다(순서는 상관없다)', async () => {
    vi.stubGlobal('fetch', ok(response));
    const prune = vi.fn();
    expect(await syncUpdates(['yeonnam', 'b'], ['cookie'], null, current(['b', 'yeonnam'], ['cookie']), prune)).toEqual(response);
    expect(prune).toHaveBeenCalledExactlyOnceWith(response);
  });

  it.each([
    ['메뉴를 더함', ['yeonnam'], ['cookie', 'new']],
    ['메뉴를 뺌', ['yeonnam'], []],
    ['상권을 더함', ['yeonnam', 'new'], ['cookie']],
    ['상권을 바꿈', ['other'], ['cookie']],
  ])('요청 중에 %s이면 정리하지 않는다', async (_, areas, menus) => {
    vi.stubGlobal('fetch', ok(response));
    const prune = vi.fn();
    await syncUpdates(['yeonnam'], ['cookie'], null, current(areas, menus), prune);
    expect(prune).not.toHaveBeenCalled();
  });
});
