"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { touchLastVisit } from "@/lib/lastVisit";

// 공개 페이지를 열 때마다 마지막 방문 시각을 갱신한다. 레이아웃은 화면을 옮겨도 남아 있어 주소를 지켜본다.
export default function LastVisitTracker() {
  const pathname = usePathname();
  useEffect(() => {
    touchLastVisit();
  }, [pathname]);
  return null;
}
