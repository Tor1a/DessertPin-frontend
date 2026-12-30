import type { TrendingMenu, TrendingRegion } from './types';

// 유행 디저트 카드의 매장 줄. 아직 판매처가 없으면 조사 중이라고 쓴다.
export function storeSummary(menu: Pick<TrendingMenu, 'storeCount'>): string {
  return menu.storeCount > 0 ? `매장 ${menu.storeCount}곳` : '판매처 조사 중';
}

// 지역 줄의 상권 목록. "성수 8 · 홍대·연남 3 · 그 외 1"처럼 판매 상권을 모두 쓰고, 상권 없는 매장은 끝에 붙인다.
export function regionAreas(region: TrendingRegion): string {
  const parts = region.areas.map((a) => `${a.name} ${a.storeCount}`);
  if (region.otherStoreCount > 0) {
    parts.push(`그 외 ${region.otherStoreCount}`);
  }
  return parts.join(' · ');
}
