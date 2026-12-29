"use client";

import { useEffect, useMemo } from "react";
import { pruneAreas } from "@/lib/favorites";
import { findMyArea } from "@/lib/myArea";
import type { AreaRef } from "@/lib/types";
import { useFavorites } from "./useFavorites";

// "내 동네"는 관심 상권의 첫 항목이다.
// pruneInvalid는 목록에 없는 저장값을 지울지 정한다. 목록이 최신에 가까운 홈에서만 켠다.
// 다른 화면의 목록은 오래됐을 수 있어, 모르는 상권은 지우지 않고 미설정으로만 보여준다.
export function useMyArea(areas: AreaRef[], { pruneInvalid }: { pruneInvalid: boolean }) {
  const { areas: saved, defaultArea, addArea, removeArea, makeDefault } = useFavorites();
  const myArea = useMemo(() => findMyArea(areas, defaultArea), [areas, defaultArea]);
  useEffect(() => {
    // 상권 목록이 비어 있으면 받지 못한 것일 수 있어 지우지 않는다.
    if (pruneInvalid && areas.length > 0) pruneAreas(areas);
  }, [saved, areas, pruneInvalid]);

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
