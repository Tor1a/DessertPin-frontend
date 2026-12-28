"use client";

import { orderAreaChips } from "@/lib/myArea";
import { recentFirstSeenLabel } from "@/lib/purchaseGuide";
import type { AreaCount, AreaRef } from "@/lib/types";
import AreaChip from "./AreaChips";
import { useMyArea } from "./useMyArea";

type Props = {
  // 이 메뉴의 판매처가 있는 상권
  areas: AreaCount[];
  // 내 동네 저장값을 확인할 전체 상권
  allAreas: AreaRef[];
  menuSlug: string;
  now: string;
};

export default function MenuAreaChips({ areas, allAreas, menuSlug, now }: Props) {
  const { myArea } = useMyArea(allAreas, { pruneInvalid: false });
  return orderAreaChips(areas, myArea).map(({ area, mine }) => (
    <li key={area.slug} className="shrink-0">
      <AreaChip area={area} menuSlug={menuSlug} mine={mine} suffix={recentFirstSeenLabel(area.latestFirstSeenOn, now)} />
    </li>
  ));
}
