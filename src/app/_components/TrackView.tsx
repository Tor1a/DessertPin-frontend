"use client";

import { useEffect } from "react";
import { sendUsage, type UsageEvent } from "@/lib/usage";

// 화면이 브라우저에 실제로 뜬 뒤에 조회를 기록한다. ISR 페이지라 서버 렌더는 조회가 아니다.
export default function TrackView({ event }: { event: UsageEvent }) {
  const { type, menuSlug, areaSlug, storeId } = event;
  useEffect(() => {
    sendUsage({ type, menuSlug, areaSlug, storeId });
  }, [type, menuSlug, areaSlug, storeId]);
  return null;
}
