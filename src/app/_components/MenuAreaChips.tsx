"use client";

import { useMemo, useState } from "react";
import { busiestRegion, groupAreasByRegion, withRegions } from "@/lib/areaRegions";
import { orderAreaChips } from "@/lib/myArea";
import type { AreaCount, PublicArea } from "@/lib/types";
import AreaChip from "./AreaChips";
import RegionTabs from "./RegionTabs";
import { useMyArea } from "./useMyArea";

type Props = {
  // 이 메뉴의 판매처가 있는 상권
  areas: AreaCount[];
  // 내 동네 저장값과 상권의 지역을 확인할 전체 상권
  allAreas: PublicArea[];
  menuSlug: string;
};

// 메뉴 페이지의 상권 칩. 상권이 많아 지역 탭으로 나눠 한 지역씩 보여 준다.
export default function MenuAreaChips({ areas, allAreas, menuSlug }: Props) {
  const { myArea } = useMyArea(allAreas, { pruneInvalid: false });
  const groups = useMemo(() => groupAreasByRegion(withRegions(areas, allAreas)), [areas, allAreas]);
  const myRegion = myArea ? (allAreas.find((a) => a.slug === myArea.slug)?.region ?? null) : null;
  const [picked, setPicked] = useState<string | null>(null);
  // 고른 지역이 없으면 내 동네의 지역, 그 지역에 판매처가 없으면 매장이 가장 많은 지역부터 연다
  const region = picked ?? (myRegion && groups.some((g) => g.region === myRegion) ? myRegion : busiestRegion(groups));
  const shown = groups.find((g) => g.region === region)?.areas ?? [];
  const chips = orderAreaChips(shown, myArea && myRegion === region ? myArea : null);

  return (
    <>
      <RegionTabs
        regions={groups.map((g) => ({ region: g.region, count: g.areas.reduce((n, a) => n + a.storeCount, 0) }))}
        current={region}
        onSelect={setPicked}
        className="-mx-4 px-4 lg:mx-0 lg:px-0"
      />
      <div className="no-scrollbar -mx-4 mt-2 overflow-x-auto px-4 py-1 lg:mx-0 lg:px-0">
        <ul aria-label={region ? `${region} 상권` : "상권"} className="flex gap-2 lg:flex-wrap">
          <li className="shrink-0">
            <span
              aria-current="page"
              className="inline-flex h-11 items-center rounded-chip bg-ink px-4 text-label font-bold whitespace-nowrap text-white"
            >
              전체
            </span>
          </li>
          {chips.map(({ area, mine }) => (
            <li key={area.slug} className="shrink-0">
              <AreaChip area={area} menuSlug={menuSlug} mine={mine} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
