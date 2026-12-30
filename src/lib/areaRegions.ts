import type { PublicArea } from './types';

export type RegionGroup = { region: string; areas: PublicArea[] };

// 수도권을 먼저, 나머지 지역은 이름순, 지역을 모르는 상권(기타)은 맨 뒤에 둔다.
const FIRST = ['서울', '경기', '인천'];
const UNKNOWN = '기타';

function rank(region: string): number {
  const i = FIRST.indexOf(region);
  if (i >= 0) return i;
  return region === UNKNOWN ? FIRST.length + 1 : FIRST.length;
}

// 상권을 지역별로 묶는다. 지역 안에서는 받은 순서를 지킨다.
export function groupAreasByRegion(areas: PublicArea[]): RegionGroup[] {
  const groups = new Map<string, PublicArea[]>();
  for (const area of areas) {
    const list = groups.get(area.region);
    if (list) list.push(area);
    else groups.set(area.region, [area]);
  }
  return [...groups.entries()]
    .map(([region, list]) => ({ region, areas: list }))
    .sort((x, y) => rank(x.region) - rank(y.region) || x.region.localeCompare(y.region, 'ko'));
}

// 처음 펼칠 지역: 저장한 상권 가운데 목록에 있는 첫 상권의 지역, 없으면 첫 지역.
export function initialRegion(groups: RegionGroup[], savedSlugs: string[]): string | null {
  for (const slug of savedSlugs) {
    const group = groups.find((g) => g.areas.some((a) => a.slug === slug));
    if (group) return group.region;
  }
  return groups[0]?.region ?? null;
}
