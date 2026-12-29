"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// 서버 렌더와 하이드레이션에서는 false. 브라우저 저장값에 따라 달라지는 부분은 true가 된 뒤에 그린다.
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
