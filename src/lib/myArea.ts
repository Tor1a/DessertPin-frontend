import type { AreaCount, AreaRef } from './types';

export const MY_AREA_KEY = 'dessertpin.myArea';

// 저장값이 깨졌거나 사라진 상권이면 null. 이름은 바뀌었을 수 있어 목록의 현재 이름을 쓴다.
export function parseMyArea(raw: string | null, areas: AreaRef[]): AreaRef | null {
  if (raw === null) {
    return null;
  }
  try {
    const saved = JSON.parse(raw) as Partial<AreaRef> | null;
    if (typeof saved?.slug !== 'string' || typeof saved.name !== 'string') {
      return null;
    }
    return areas.find((a) => a.slug === saved.slug) ?? null;
  } catch {
    return null;
  }
}

// 상권 목록이 비어 있으면 저장값이 틀린 것인지 알 수 없으므로 지우지 않는다.
export function shouldDiscardMyArea(raw: string | null, areas: AreaRef[]): boolean {
  return raw !== null && areas.length > 0 && parseMyArea(raw, areas) === null;
}

export function orderArrivals<T extends { areaSlug: string }>(list: T[], slug: string | null): { item: T; mine: boolean }[] {
  const marked = list.map((item) => ({ item, mine: item.areaSlug === slug }));
  return [...marked.filter((x) => x.mine), ...marked.filter((x) => !x.mine)];
}

// 내 동네에 판매처가 없어도 0곳 칩을 만들어 그 상권 화면으로 갈 수 있게 한다.
export function orderAreaChips(areas: AreaCount[], my: AreaRef | null): { area: AreaCount; mine: boolean }[] {
  const others = areas.filter((a) => a.slug !== my?.slug).map((area) => ({ area, mine: false }));
  if (!my) {
    return others;
  }
  const own = areas.find((a) => a.slug === my.slug) ?? { ...my, storeCount: 0, latestFirstSeenOn: null };
  return [{ area: own, mine: true }, ...others];
}
