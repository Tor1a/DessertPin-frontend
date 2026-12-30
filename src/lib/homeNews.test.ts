import { describe, expect, it } from 'vitest';
import { newsView, splitArrivalsByFavorites } from './homeNews';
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

describe('newsView', () => {
  const view = (favs: string[], headline: string | null = null) => {
    const v = newsView(arrivals, favs, headline);
    return v && slugs(v.cards);
  };

  it('관심 상권이 없으면(서버 렌더 포함) 카드 없이 섹션만 남겨 상권 저장을 안내한다', () => {
    expect(view([])).toEqual([]);
  });

  it('관심 상권의 카드만 관심 순서로 보이고 다른 동네는 보이지 않는다', () => {
    expect(view(['c', 'a'])).toEqual(['c', 'a']);
  });

  it('관심 상권에 새 소식도 새 판매처 줄도 없으면 섹션을 숨긴다', () => {
    expect(view(['z'])).toBeNull();
    expect(newsView([], ['a'], null)).toBeNull();
    expect(view(['z'], '지난 방문 이후 새 판매처가 없어요')).toEqual([]);
  });
});
