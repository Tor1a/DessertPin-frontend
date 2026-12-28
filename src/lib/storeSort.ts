import { distanceLabel } from './publicFormat';
import type { LatLng, PublicStore } from './types';

export type SortKey = 'published' | 'areaCenter' | 'mine';

const EARTH_RADIUS_M = 6_371_000;
const rad = (deg: number) => (deg * Math.PI) / 180;

export function haversineMeters(a: LatLng, b: LatLng): number {
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export function sortStores(stores: PublicStore[], key: SortKey, myPos: LatLng | null): PublicStore[] {
  if (key === 'mine' && !myPos) {
    return [...stores];
  }
  // 작을수록 앞. 거리를 모르는 매장은 뒤로 보낸다.
  const rank = (s: PublicStore): number => {
    if (key === 'published') {
      return -Date.parse(s.publishedAt);
    }
    if (key === 'areaCenter') {
      return s.distanceMeters ?? Number.MAX_VALUE;
    }
    return haversineMeters(myPos!, s);
  };
  // 이름 동순위는 서버(SQL collate "C", Java)와 같게 코드 순서로 비교한다.
  const byName = (a: PublicStore, b: PublicStore) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  return [...stores].sort((a, b) => rank(a) - rank(b) || byName(a, b));
}

// 거리는 정렬 기준과 같은 것만 적는다. 최근 등재 순이면 적지 않는다.
export function sortDistanceText(store: PublicStore, key: SortKey, myPos: LatLng | null): string | null {
  if (key === 'areaCenter' && store.distanceMeters !== null) {
    return `상권 중심에서 ${distanceLabel(store.distanceMeters)}`;
  }
  if (key === 'mine' && myPos) {
    return `내 위치에서 ${distanceLabel(haversineMeters(myPos, store))}`;
  }
  return null;
}
