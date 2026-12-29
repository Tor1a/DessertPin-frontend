import type { AreaCount, AreaRef } from './types';

// 관심 상권이 생기기 전의 저장 키. 옮긴 뒤 지운다.
export const MY_AREA_KEY = 'dessertpin.myArea';

// 목록에 없는 저장값은 미설정이다. 이름은 바뀌었을 수 있어 목록의 현재 이름을 쓴다.
export function findMyArea(areas: AreaRef[], saved: AreaRef | null): AreaRef | null {
  return areas.find((a) => a.slug === saved?.slug) ?? null;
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
