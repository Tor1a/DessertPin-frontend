"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { MY_AREA_KEY, parseMyArea, shouldDiscardMyArea } from "@/lib/myArea";
import type { AreaRef } from "@/lib/types";

const listeners = new Set<() => void>();
// 저장소에 쓰지 못했을 때 이번 방문 동안 대신 보여줄 값
let unsaved: string | null | undefined;

function read(): string | null {
  if (unsaved !== undefined) return unsaved;
  try {
    return localStorage.getItem(MY_AREA_KEY);
  } catch {
    return null;
  }
}

function write(value: string | null) {
  try {
    if (value === null) localStorage.removeItem(MY_AREA_KEY);
    else localStorage.setItem(MY_AREA_KEY, value);
    unsaved = undefined;
  } catch {
    unsaved = value;
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  // 다른 탭에서 바꾼 값도 반영한다. key가 null이면 저장소 전체가 비워진 것이다.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== MY_AREA_KEY && e.key !== null) return;
    unsaved = undefined;
    fn();
  };
  listeners.add(fn);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

const serverSnapshot = () => null;
const choose = (area: AreaRef) => write(JSON.stringify({ slug: area.slug, name: area.name }));
const clear = () => write(null);

// 서버 렌더와 하이드레이션에서는 항상 미설정이라 서버 HTML이 방문자마다 같다.
// pruneInvalid는 목록에 없는 저장값을 지울지 정한다. 목록이 최신에 가까운 홈에서만 켠다.
// 다른 화면의 목록은 오래됐을 수 있어, 모르는 상권은 지우지 않고 미설정으로만 보여준다.
export function useMyArea(areas: AreaRef[], { pruneInvalid }: { pruneInvalid: boolean }) {
  const raw = useSyncExternalStore(subscribe, read, serverSnapshot);
  const myArea = useMemo(() => parseMyArea(raw, areas), [raw, areas]);
  useEffect(() => {
    if (pruneInvalid && shouldDiscardMyArea(raw, areas)) write(null);
  }, [raw, areas, pruneInvalid]);
  return { myArea, choose, clear };
}
