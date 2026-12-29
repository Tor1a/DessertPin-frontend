"use client";

import { useState } from "react";
import { MAX_FAV_MENUS, type Fav } from "@/lib/favorites";
import { sendUsage } from "@/lib/usage";
import { useFavorites } from "./useFavorites";

// 메뉴 제목 옆의 관심 메뉴 저장 버튼. 서버 렌더에서는 늘 저장 안 된 모습이다.
export default function FavoriteMenuButton({ slug, name }: Fav) {
  const { menus, toggleMenu } = useFavorites();
  const [full, setFull] = useState(false);
  const saved = menus.some((menu) => menu.slug === slug);

  function toggle() {
    const ok = toggleMenu({ slug, name });
    setFull(!ok);
    if (ok) sendUsage({ type: saved ? "FAVORITE_REMOVE" : "FAVORITE_ADD" });
  }

  return (
    <div className="max-w-full">
      <button
        type="button"
        aria-pressed={saved}
        onClick={toggle}
        className={`inline-flex h-11 items-center rounded-chip border px-4 text-label font-semibold whitespace-nowrap transition-colors ${saved ? "border-ink bg-ink text-white" : "border-line-strong bg-surface text-ink hover:border-ink hover:bg-sunken"}`}
      >
        {saved ? "★" : "☆"} 관심 메뉴
      </button>
      {/* 안내를 읽어 주도록 영역은 남겨 두고 내용만 바꾼다 */}
      <p role="status" className="text-caption text-ink-3 not-empty:mt-2">
        {full ? `관심 메뉴는 ${MAX_FAV_MENUS}개까지 저장할 수 있어요` : null}
      </p>
    </div>
  );
}
