"use client";

import { createContext, useContext, type ReactNode } from "react";

type Tracking = { menuSlug: string; areaSlug?: string };

const Context = createContext<Tracking | null>(null);

// 매장 링크 클릭이 어느 메뉴(상권) 화면에서 났는지 알려준다. 감싸지 않은 화면에서는 기록하지 않는다.
export default function TrackingContext({ menuSlug, areaSlug, children }: Tracking & { children: ReactNode }) {
  return <Context value={{ menuSlug, areaSlug }}>{children}</Context>;
}

export const useTracking = () => useContext(Context);
