import type { DessertStore, TrendTag } from '../_data/stores';

export type SortKey = 'distance' | 'popular' | 'recent';
export type LatLng = { lat: number; lng: number };

export const SORT_LABELS: Record<SortKey, string> = {
  distance: '가까운순',
  popular: '인기순',
  recent: '최신등록순',
};

/* ───────── 거리·숫자 표기 ───────── */

export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

export function formatPrice(won: number): string {
  return `${won.toLocaleString('ko-KR')}원`;
}

export function formatCount(n: number): string {
  return n.toLocaleString('ko-KR');
}

export function formatReportedAgo(minutes: number): string {
  if (minutes < 60) return `${minutes}분 전`;
  return `${Math.floor(minutes / 60)}시간 전`;
}

/* ───────── 필터·정렬 ───────── */

export type Bounds = { north: number; south: number; east: number; west: number };

export type StoreFilter = {
  query: string;
  tag: TrendTag | null;
  openNow: boolean;
  takeout: boolean;
  savedOnly: boolean;
  savedIds: ReadonlySet<string>;
  bounds: Bounds | null;
};

export const EMPTY_FILTER: StoreFilter = {
  query: '',
  tag: null,
  openNow: false,
  takeout: false,
  savedOnly: false,
  savedIds: new Set(),
  bounds: null,
};

const normalize = (s: string) => s.replace(/[\s#]/g, '').toLowerCase();

export function matchesQuery(store: DessertStore, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  const haystack = [store.name, store.area, store.address, store.menu.name, ...store.tags].map(normalize);
  return haystack.some((h) => h.includes(q));
}

export function filterStores(stores: DessertStore[], f: StoreFilter): DessertStore[] {
  return stores.filter((s) => {
    if (!matchesQuery(s, f.query)) return false;
    if (f.tag && !s.tags.includes(f.tag)) return false;
    if (f.openNow && s.open !== 'OPEN') return false;
    if (f.takeout && !s.takeout) return false;
    if (f.savedOnly && !f.savedIds.has(s.id)) return false;
    if (f.bounds) {
      const b = f.bounds;
      if (s.lat > b.north || s.lat < b.south || s.lng > b.east || s.lng < b.west) return false;
    }
    return true;
  });
}

/** 평점에 리뷰 수 가중을 준 인기 점수. 리뷰가 적은 고평점이 위로 튀지 않게 한다. */
export function popularityScore(s: DessertStore): number {
  return s.rating * Math.log10(s.reviewCount + 10);
}

export function sortStores(stores: DessertStore[], sort: SortKey, origin: LatLng): DessertStore[] {
  const list = [...stores];
  switch (sort) {
    case 'distance':
      return list.sort((a, b) => distanceMeters(origin, a) - distanceMeters(origin, b));
    case 'popular':
      return list.sort((a, b) => popularityScore(b) - popularityScore(a));
    case 'recent':
      return list.sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
  }
}

/* ───────── 사진 위 뱃지 ───────── */

export type PhotoBadge = { kind: 'soldout' | 'low' | 'waiting' | 'new'; label: string };

/** 사진 위에는 최대 2개만 올린다. 품절이면 다른 정보 대신 품절 뱃지 하나만 올린다. */
export function photoBadges(s: DessertStore): PhotoBadge[] {
  if (s.stock === 'SOLD_OUT') return [{ kind: 'soldout', label: '오늘 품절' }];
  const badges: PhotoBadge[] = [];
  if (s.stock === 'LOW') badges.push({ kind: 'low', label: '품절 임박' });
  if (s.waitingTeams && s.open === 'OPEN') badges.push({ kind: 'waiting', label: `웨이팅 ${s.waitingTeams}팀` });
  if (s.isNewMenu) badges.push({ kind: 'new', label: '신메뉴' });
  return badges.slice(0, 2);
}

/* ───────── 지도 투영·클러스터 ───────── */

/** 서울 도심 기준점. 배율 1에서 1px ≈ 40m. */
const ORIGIN = { lat: 37.545, lng: 127.005 };
const PX_PER_DEG_LNG = 2200;
const PX_PER_DEG_LAT = 2775;

export type Point = { x: number; y: number };

export function project({ lat, lng }: LatLng): Point {
  return { x: (lng - ORIGIN.lng) * PX_PER_DEG_LNG, y: -(lat - ORIGIN.lat) * PX_PER_DEG_LAT };
}

export function unproject({ x, y }: Point): LatLng {
  return { lat: ORIGIN.lat - y / PX_PER_DEG_LAT, lng: ORIGIN.lng + x / PX_PER_DEG_LNG };
}

export type Viewport = { center: Point; scale: number; width: number; height: number };

export function toScreen(p: Point, v: Viewport): Point {
  return { x: (p.x - v.center.x) * v.scale + v.width / 2, y: (p.y - v.center.y) * v.scale + v.height / 2 };
}

export function viewportBounds(v: Viewport): Bounds {
  const halfW = v.width / 2 / v.scale;
  const halfH = v.height / 2 / v.scale;
  const nw = unproject({ x: v.center.x - halfW, y: v.center.y - halfH });
  const se = unproject({ x: v.center.x + halfW, y: v.center.y + halfH });
  return { north: nw.lat, west: nw.lng, south: se.lat, east: se.lng };
}

export type Cluster = { key: string; ids: string[]; x: number; y: number };

/**
 * 화면 좌표 기준 탐욕 클러스터링. 먼저 들어온 점을 중심으로 radius 안의 점을 묶고,
 * 묶인 점들의 평균 위치로 중심을 옮긴다.
 */
export function clusterPoints(points: { id: string; x: number; y: number }[], radius: number): Cluster[] {
  const clusters: { ids: string[]; sx: number; sy: number }[] = [];
  for (const p of points) {
    const hit = clusters.find((c) => {
      const cx = c.sx / c.ids.length;
      const cy = c.sy / c.ids.length;
      return Math.hypot(cx - p.x, cy - p.y) <= radius;
    });
    if (hit) {
      hit.ids.push(p.id);
      hit.sx += p.x;
      hit.sy += p.y;
    } else {
      clusters.push({ ids: [p.id], sx: p.x, sy: p.y });
    }
  }
  return clusters.map((c) => ({
    key: [...c.ids].sort().join('|'),
    ids: c.ids,
    x: c.sx / c.ids.length,
    y: c.sy / c.ids.length,
  }));
}

/** 주어진 점들이 화면에 여백을 두고 모두 들어오는 뷰포트 */
export function fitViewport(
  points: Point[],
  width: number,
  height: number,
  padding = 64,
  maxScale = 6,
): Viewport {
  if (points.length === 0) return { center: { x: 0, y: 0 }, scale: 1.4, width, height };
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);
  const scale = Math.min(
    maxScale,
    Math.max(0.6, Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY)),
  );
  return { center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 }, scale, width, height };
}
