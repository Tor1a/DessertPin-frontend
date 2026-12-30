import type { TrendingMenu } from './types';

// 유행 디저트 카드의 매장 줄. 아직 판매처가 없으면 조사 중이라고 쓴다.
export function storeSummary(menu: Pick<TrendingMenu, 'storeCount'>): string {
  return menu.storeCount > 0 ? `매장 ${menu.storeCount}곳` : '판매처 조사 중';
}
