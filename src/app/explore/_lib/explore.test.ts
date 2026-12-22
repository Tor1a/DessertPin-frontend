import { describe, expect, it } from 'vitest';
import { STORES, type DessertStore } from '../_data/stores';
import {
  EMPTY_FILTER,
  clusterPoints,
  distanceMeters,
  filterStores,
  formatDistance,
  photoBadges,
  project,
  sortStores,
  toScreen,
  unproject,
  viewportBounds,
} from './explore';

const base = STORES[0];
const store = (over: Partial<DessertStore>): DessertStore => ({ ...base, ...over });

describe('formatDistance', () => {
  it('1km 미만은 10m 단위 미터, 이상은 소수 첫째 자리 km', () => {
    expect(formatDistance(347)).toBe('350m');
    expect(formatDistance(3)).toBe('10m');
    expect(formatDistance(1234)).toBe('1.2km');
  });
});

describe('filterStores', () => {
  it('검색어는 공백과 #을 무시하고 메뉴·지역·태그에서 찾는다', () => {
    const names = filterStores(STORES, { ...EMPTY_FILTER, query: '#수건 케이크' }).map((s) => s.id);
    expect(names).toContain('cream-rolling');
    expect(names).toContain('towel-crepe-hannam');
    expect(filterStores(STORES, { ...EMPTY_FILTER, query: '익선' })).toHaveLength(2);
  });

  it('지금 오픈중은 OPEN만 남긴다', () => {
    const list = filterStores(STORES, { ...EMPTY_FILTER, openNow: true });
    expect(list.every((s) => s.open === 'OPEN')).toBe(true);
    expect(list.length).toBeLessThan(STORES.length);
  });

  it('저장한 매장만 보기', () => {
    const list = filterStores(STORES, { ...EMPTY_FILTER, savedOnly: true, savedIds: new Set(['matcha-stand']) });
    expect(list.map((s) => s.id)).toEqual(['matcha-stand']);
  });

  it('지도 범위 밖 매장은 뺀다', () => {
    const bounds = { north: 37.56, south: 37.53, east: 127.07, west: 127.03 };
    const list = filterStores(STORES, { ...EMPTY_FILTER, bounds });
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((s) => s.area === '성수동' || s.area === '압구정')).toBe(true);
  });
});

describe('sortStores', () => {
  it('가까운순은 기준 위치에서 가까운 매장부터', () => {
    const origin = { lat: 37.5741, lng: 126.9898 };
    const sorted = sortStores(STORES, 'distance', origin);
    expect(sorted[0].id).toBe('matcha-stand');
    for (let i = 1; i < sorted.length; i++) {
      expect(distanceMeters(origin, sorted[i])).toBeGreaterThanOrEqual(distanceMeters(origin, sorted[i - 1]));
    }
  });

  it('최신등록순은 등록일 내림차순', () => {
    const sorted = sortStores(STORES, 'recent', base);
    expect(sorted[0].registeredAt >= sorted[1].registeredAt).toBe(true);
  });

  it('원본 배열을 바꾸지 않는다', () => {
    const before = STORES.map((s) => s.id);
    sortStores(STORES, 'popular', base);
    expect(STORES.map((s) => s.id)).toEqual(before);
  });
});

describe('photoBadges', () => {
  it('품절이면 다른 뱃지 없이 품절 뱃지 하나만 올린다', () => {
    expect(photoBadges(store({ stock: 'SOLD_OUT', isNewMenu: true, waitingTeams: 3 }))).toEqual([
      { kind: 'soldout', label: '오늘 품절' },
    ]);
  });

  it('최대 2개, 품절 임박 → 웨이팅 → 신메뉴 순', () => {
    const badges = photoBadges(store({ stock: 'LOW', waitingTeams: 3, isNewMenu: true, open: 'OPEN' }));
    expect(badges.map((b) => b.kind)).toEqual(['low', 'waiting']);
  });

  it('영업 중이 아니면 웨이팅을 보이지 않는다', () => {
    const badges = photoBadges(store({ stock: 'AVAILABLE', waitingTeams: 3, isNewMenu: false, open: 'BREAK' }));
    expect(badges).toEqual([]);
  });
});

describe('지도 투영', () => {
  it('project와 unproject는 서로 되돌린다', () => {
    const back = unproject(project(base));
    expect(back.lat).toBeCloseTo(base.lat, 9);
    expect(back.lng).toBeCloseTo(base.lng, 9);
  });

  it('뷰포트 중심은 화면 가운데에 온다', () => {
    const p = project(base);
    const v = { center: p, scale: 3, width: 800, height: 600 };
    expect(toScreen(p, v)).toEqual({ x: 400, y: 300 });
    const b = viewportBounds(v);
    expect(b.north).toBeGreaterThan(base.lat);
    expect(b.south).toBeLessThan(base.lat);
  });
});

describe('clusterPoints', () => {
  it('반경 안의 점은 하나로 묶고 평균 위치에 둔다', () => {
    const clusters = clusterPoints(
      [
        { id: 'a', x: 0, y: 0 },
        { id: 'b', x: 10, y: 0 },
        { id: 'c', x: 200, y: 200 },
      ],
      40,
    );
    expect(clusters).toHaveLength(2);
    expect(clusters[0]).toMatchObject({ ids: ['a', 'b'], x: 5, y: 0, key: 'a|b' });
    expect(clusters[1].ids).toEqual(['c']);
  });
});
