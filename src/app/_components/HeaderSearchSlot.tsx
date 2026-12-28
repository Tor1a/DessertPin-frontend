"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// 홈과 검색 화면은 본문에 큰 검색창이 있어 머리글 검색창을 숨긴다.
const PAGES_WITH_OWN_SEARCH = new Set(["/", "/search"]);

export default function HeaderSearchSlot({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (PAGES_WITH_OWN_SEARCH.has(pathname)) {
    return null;
  }
  return children;
}
