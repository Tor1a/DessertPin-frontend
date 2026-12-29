import { describe, expect, it } from 'vitest';
import { isHomeEmpty, moreButtonLabel, splitArrivalsByFavorites } from './homeNews';
import { updatesHeadline } from './updates';

const arrivals = [{ areaSlug: 'a' }, { areaSlug: 'b' }, { areaSlug: 'c' }];
const slugs = (list: { areaSlug: string }[]) => list.map((x) => x.areaSlug);
const split = (favs: string[]) => {
  const { mine, others } = splitArrivalsByFavorites(arrivals, favs);
  return { mine: slugs(mine), others: slugs(others) };
};

describe('splitArrivalsByFavorites', () => {
  it('firstVisitShowsFavoriteAreaCardsOnly', () => {
    // 지난 방문 기록이 없으면 새 판매처 줄은 없고, 관심 상권 카드만 관심 순서로 먼저 보인다
    expect(updatesHeadline(null, 2)).toBeNull();
    expect(split(['c', 'a'])).toEqual({ mine: ['c', 'a'], others: ['b'] });
  });

  it('favoriteAreaWithoutArrivals', () => {
    expect(split(['z'])).toEqual({ mine: [], others: ['a', 'b', 'c'] });
  });

  it('noFavoritesAllInOthersShown', () => {
    expect(split([])).toEqual({ mine: [], others: ['a', 'b', 'c'] });
  });
});

describe('isHomeEmpty', () => {
  const menu = { slug: 'cookie', name: '쿠키' };

  it('allEmptyShowsSingleNote', () => {
    expect(isHomeEmpty({ newlyTrending: [], arrivals: [], tracking: [] })).toBe(true);
  });

  it('하나라도 있으면 빈 홈이 아니다', () => {
    const empty = { newlyTrending: [], arrivals: [], tracking: [] };
    expect(isHomeEmpty({ ...empty, newlyTrending: [{ ...menu, trendingAt: '2026-12-28' }] })).toBe(false);
    expect(isHomeEmpty({ ...empty, arrivals: [{ areaSlug: 'a', areaName: '가', entries: [] }] })).toBe(false);
    expect(isHomeEmpty({ ...empty, tracking: [menu] })).toBe(false);
  });
});

it('moreButtonLabel', () => {
  expect(moreButtonLabel(3)).toBe('다른 동네 3곳 더 보기');
});
