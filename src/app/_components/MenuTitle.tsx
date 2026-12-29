import type { ReactNode } from "react";
import FavoriteMenuButton from "@/app/_components/FavoriteMenuButton";
import StatusBadge from "@/app/_components/StatusBadge";
import { statusSinceLabel } from "@/lib/menuIntro";
import { monthDay } from "@/lib/publicFormat";
import type { PublicMenu, PublicMenuDetail } from "@/lib/types";

// 메뉴·상권 × 메뉴 페이지의 제목 묶음. 상태 뱃지, 단계 시작일·공개 사유, 발견일만 사실대로 적는다.
type Props = {
  menu: PublicMenu & Partial<Pick<PublicMenuDetail, "statusSince" | "statusReason">>;
  children: ReactNode;
};

export default function MenuTitle({ menu, children }: Props) {
  const hasStatus = menu.status !== "CANDIDATE";
  const since = hasStatus ? statusSinceLabel(menu.statusSince ?? null, menu.statusReason ?? null) : null;
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h1 className="min-w-0 text-display font-extrabold text-ink [overflow-wrap:anywhere] lg:text-[2.25rem]">{children}</h1>
        <FavoriteMenuButton slug={menu.slug} name={menu.name} />
      </div>
      {(hasStatus || menu.trendingAt) && (
        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-ink-2">
          <StatusBadge status={menu.status} />
          {since && <span className="min-w-0 tabular-nums [overflow-wrap:anywhere]">{since}</span>}
          {menu.trendingAt && (
            <span className="tabular-nums">
              {monthDay(menu.trendingAt)} 발견
            </span>
          )}
        </p>
      )}
    </div>
  );
}
