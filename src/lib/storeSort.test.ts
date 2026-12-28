import { describe, expect, it } from 'vitest';
import { haversineMeters, sortDistanceText, sortStores } from './storeSort';
import type { PublicStore } from './types';

const store = (name: string, over: Partial<PublicStore>): PublicStore => ({
  storeId: name,
  name,
  address: '',
  lat: 37.5,
  lng: 127,
  instagramHandle: null,
  orderUrl: null,
  areas: [],
  lastVerifiedAt: '2026-12-20T00:00:00Z',
  firstSeenOn: null,
  publishedAt: '2026-12-01T00:00:00Z',
  distanceMeters: null,
  offerings: [],
  ...over,
});

const stores = [
  store('다', { publishedAt: '2026-12-01T00:00:00Z', distanceMeters: null, lat: 37.51 }),
  store('나', { publishedAt: '2026-12-03T00:00:00.5Z', distanceMeters: 500, lat: 37.53 }),
  store('라', { publishedAt: '2026-12-03T00:00:00Z', distanceMeters: 100, lat: 37.52 }),
  store('가', { publishedAt: '2026-12-01T00:00:00Z', distanceMeters: 500, lat: 37.51 }),
];
const names = (list: PublicStore[]) => list.map((s) => s.name);

describe('sortStores', () => {
  it('published: 최근 등재 순, 같으면 이름순', () => {
    expect(names(sortStores(stores, 'published', null))).toEqual(['나', '라', '가', '다']);
  });

  it('areaCenter: 가까운 순, null은 뒤, 같으면 이름순', () => {
    expect(names(sortStores(stores, 'areaCenter', null))).toEqual(['라', '가', '나', '다']);
  });

  it('mine: 내 위치에서 가까운 순, 같으면 이름순', () => {
    expect(names(sortStores(stores, 'mine', { lat: 37.5, lng: 127 }))).toEqual(['가', '다', '라', '나']);
  });

  it('이름 동순위는 로케일이 아니라 코드 순서', () => {
    const tied = [store('가게', {}), store('cafe', {}), store('Cafe', {})];
    expect(names(sortStores(tied, 'published', null))).toEqual(['Cafe', 'cafe', '가게']);
  });

  it('mine인데 위치가 없으면 입력 순서', () => {
    expect(names(sortStores(stores, 'mine', null))).toEqual(['다', '나', '라', '가']);
  });

  it('원본 배열을 바꾸지 않고 새 배열을 돌려준다', () => {
    for (const key of ['published', 'areaCenter', 'mine'] as const) {
      expect(sortStores(stores, key, null)).not.toBe(stores);
    }
    expect(names(stores)).toEqual(['다', '나', '라', '가']);
  });
});

describe('haversineMeters', () => {
  it('서울-부산은 약 325km', () => {
    const meters = haversineMeters({ lat: 37.5665, lng: 126.978 }, { lat: 35.1796, lng: 129.0756 });
    expect(meters).toBeGreaterThan(320_000);
    expect(meters).toBeLessThan(330_000);
  });
});

describe('sortDistanceText', () => {
  const target = store('가', { lat: 37.51, lng: 127, distanceMeters: 350 });
  const myPos = { lat: 37.5, lng: 127 };

  it('상권 중심 순이면 상권 중심 거리', () => {
    expect(sortDistanceText(target, 'areaCenter', myPos)).toBe('상권 중심에서 350m');
  });

  it('내 위치 순이면 내 위치 거리', () => {
    expect(sortDistanceText(target, 'mine', myPos)).toBe('내 위치에서 1.1km');
  });

  it('최근 등재 순이면 거리를 적지 않는다', () => {
    expect(sortDistanceText(target, 'published', myPos)).toBeNull();
  });

  it('거리를 모르면 적지 않는다', () => {
    expect(sortDistanceText(store('나', {}), 'areaCenter', null)).toBeNull();
    expect(sortDistanceText(target, 'mine', null)).toBeNull();
  });
});
