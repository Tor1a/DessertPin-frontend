"use client";

import { useEffect, useMemo } from "react";
import type { AreaRef } from "@/lib/types";
import { useFavorites } from "./useFavorites";

// "내 동네"는 관심 상권의 첫 항목이다.
// pruneInvalid는 목록에 없는 저장값을 지울지 정한다. 목록이 최신에 가까운 홈에서만 켠다.
// 다른 화면의 목록은 오래됐을 수 있어, 모르는 상권은 지우지 않고 미설정으로만 보여준다.
export function useMyArea(areas: AreaRef[], { pruneInvalid }: { pruneInvalid: boolean }) {
  const { areas: saved, defaultArea, addArea, removeArea, makeDefault, prune } = useFavorites();
  // 이름은 바뀌었을 수 있어 목록의 현재 이름을 쓴다.
  const myArea = useMemo(() => areas.find((a) => a.slug === defaultArea?.slug) ?? null, [areas, defaultArea]);
  useEffect(() => {
    if (pruneInvalid) prune({ menus: [], areas });
  }, [saved, areas, pruneInvalid, prune]);

  // false면 관심 상권이 가득 차서 고르지 못한 것
  const choose = (area: AreaRef) => {
    const added = addArea(area);
    if (added) makeDefault(area.slug);
    return added;
  };
  const clear = () => {
    if (defaultArea) removeArea(defaultArea.slug);
  };
  return { myArea, choose, clear };
}
