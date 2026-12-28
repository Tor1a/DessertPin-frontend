import type { PublicStore } from './types';

export const FILTER_MODES = ['WALK_IN', 'RESERVATION', 'DELIVERY_ONLY'] as const;
export type FilterMode = (typeof FILTER_MODES)[number];
export const FILTER_LABELS: Record<FilterMode, string> = {
  WALK_IN: '방문 구매',
  RESERVATION: '예약',
  DELIVERY_ONLY: '배달',
};

type Filterable = Pick<PublicStore, 'offerings'>;

// 목록에 하나라도 쓰인 방식만, 칩에 놓는 순서로.
export function availableModes(stores: Filterable[]): FilterMode[] {
  return FILTER_MODES.filter((mode) => stores.some((s) => s.offerings.some((o) => o.purchaseMode === mode)));
}

export function filterByModes<T extends Filterable>(
  stores: T[],
  modes: FilterMode[],
): { stores: T[]; unknownExcluded: number } {
  if (modes.length === 0) {
    return { stores, unknownExcluded: 0 };
  }
  const wanted = new Set<string>(modes);
  return {
    stores: stores.filter((s) => s.offerings.some((o) => wanted.has(o.purchaseMode))),
    // UNKNOWN뿐인 매장은 어떤 방식을 골라도 빠지므로, 조건에 안 맞는 것과 구분해 알려 준다.
    unknownExcluded: stores.filter((s) => s.offerings.every((o) => o.purchaseMode === 'UNKNOWN')).length,
  };
}
