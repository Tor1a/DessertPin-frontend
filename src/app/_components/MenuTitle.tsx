import type { ReactNode } from "react";
import StatusBadge from "@/app/_components/StatusBadge";
import { monthDay } from "@/lib/publicFormat";
import type { PublicMenu } from "@/lib/types";

// 메뉴·상권 × 메뉴 페이지의 제목 묶음. 상태 뱃지와 발견일만 사실대로 적는다.
export default function MenuTitle({ menu, children }: { menu: PublicMenu; children: ReactNode }) {
  const hasStatus = menu.status !== "CANDIDATE";
  return (
    <div>
      <h1 className="text-display font-extrabold text-ink [overflow-wrap:anywhere] lg:text-[2.25rem]">{children}</h1>
      {(hasStatus || menu.trendingAt) && (
        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-ink-2">
          <StatusBadge status={menu.status} />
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
