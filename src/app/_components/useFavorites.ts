"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  MAX_FAV_AREAS,
  MAX_FAV_MENUS,
  addArea,
  areasStore,
  makeDefault,
  menusStore,
  parseFavs,
  prune,
  removeArea,
  toggleMenu,
} from "@/lib/favorites";

// 서버 렌더와 하이드레이션에서는 항상 비어 있어 서버 HTML이 방문자마다 같다.
const serverSnapshot = () => null;

// prune(valid)은 valid에 없는 저장 항목을 지운다(빈 목록이면 전부). 조회에 성공한 응답이고,
// 요청한 목록이 지금 저장 목록과 같을 때만 부른다. 조회에 실패했으면 부르지 않는다.
export function useFavorites() {
  const menusRaw = useSyncExternalStore(menusStore.subscribe, menusStore.read, serverSnapshot);
  const areasRaw = useSyncExternalStore(areasStore.subscribe, areasStore.read, serverSnapshot);
  const menus = useMemo(() => parseFavs(menusRaw, MAX_FAV_MENUS), [menusRaw]);
  const areas = useMemo(() => parseFavs(areasRaw, MAX_FAV_AREAS), [areasRaw]);
  return { menus, areas, defaultArea: areas[0] ?? null, toggleMenu, addArea, removeArea, makeDefault, prune };
}
