"use client";

import { useSyncExternalStore } from "react";
import { lastVisitStore, readBaseline } from "@/lib/lastVisit";

const serverSnapshot = () => null;

// 지난 방문 시각. 갱신은 공개 레이아웃의 LastVisitTracker가 한다.
export function useLastVisit(): string | null {
  return useSyncExternalStore(lastVisitStore.subscribe, readBaseline, serverSnapshot);
}
