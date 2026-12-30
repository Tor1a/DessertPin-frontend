import type { TrendingMenu } from './types';

// 유행 디저트 카드의 매장 줄. 아직 판매처가 없으면 조사 중이라고 쓴다.
export function storeSummary(menu: Pick<TrendingMenu, 'storeCount'>): string {
  return menu.storeCount > 0 ? `매장 ${menu.storeCount}곳` : '판매처 조사 중';
}

// 유행 디저트 카드의 동네 줄. 매장이 많은 상권부터 "홍대 4 · 강남 3 외 2곳"처럼 쓴다. 상권이 없으면 null.
export function areaSummary(menu: Pick<TrendingMenu, 'areas' | 'areaCount'>): string | null {
  if (menu.areas.length === 0) {
    return null;
  }
  const shown = menu.areas.map((a) => `${a.name} ${a.storeCount}`).join(' · ');
  const rest = menu.areaCount - menu.areas.length;
  return rest > 0 ? `${shown} 외 ${rest}곳` : shown;
}
