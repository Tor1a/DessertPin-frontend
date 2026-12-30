import type { AreaRef, PublicArea } from './types';

type Regioned = { slug: string; region: string };
export type RegionGroup<T extends Regioned = PublicArea> = {
  region: string;
  areas: T[];
};

// 수도권을 먼저, 나머지 지역은 이름순, 지역을 모르는 상권(기타)은 맨 뒤에 둔다.
const FIRST = ['서울', '경기', '인천'];
const UNKNOWN = '기타';

function rank(region: string): number {
  const i = FIRST.indexOf(region);
  if (i >= 0) return i;
  return region === UNKNOWN ? FIRST.length + 1 : FIRST.length;
}

// 상권을 지역별로 묶는다. 지역 안에서는 받은 순서를 지킨다.
export function groupAreasByRegion<T extends Regioned>(
  areas: T[],
): RegionGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const area of areas) {
    const list = groups.get(area.region);
    if (list) list.push(area);
    else groups.set(area.region, [area]);
  }
  return [...groups.entries()]
    .map(([region, list]) => ({ region, areas: list }))
    .sort(
      (x, y) =>
        rank(x.region) - rank(y.region) ||
        x.region.localeCompare(y.region, 'ko'),
    );
}

// 처음 펼칠 지역: 저장한 상권 가운데 목록에 있는 첫 상권의 지역, 없으면 첫 지역.
export function initialRegion<T extends Regioned>(
  groups: RegionGroup<T>[],
  savedSlugs: string[],
): string | null {
  for (const slug of savedSlugs) {
    const group = groups.find((g) => g.areas.some((a) => a.slug === slug));
    if (group) return group.region;
  }
  return groups[0]?.region ?? null;
}

// 메뉴의 상권별 매장 수에 공개 상권 목록의 지역을 붙인다. 목록에 없는 상권은 기타다.
export function withRegions<T extends AreaRef>(
  areas: T[],
  all: PublicArea[],
): (T & { region: string })[] {
  const regionOf = new Map(all.map((a) => [a.slug, a.region]));
  return areas.map((a) => ({ ...a, region: regionOf.get(a.slug) ?? UNKNOWN }));
}

// 매장이 가장 많은 지역. 같으면 앞에 놓인 지역이다.
export function busiestRegion<T extends Regioned & { storeCount: number }>(
  groups: RegionGroup<T>[],
): string | null {
  let best: { region: string; total: number } | null = null;
  for (const g of groups) {
    const total = g.areas.reduce((sum, a) => sum + a.storeCount, 0);
    if (!best || total > best.total) best = { region: g.region, total };
  }
  return best?.region ?? null;
}
