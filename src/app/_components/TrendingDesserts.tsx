import Link from "next/link";
import { monthDay } from "@/lib/publicFormat";
import { storeSummary } from "@/lib/trendingCards";
import type { TrendingMenu } from "@/lib/types";

// 홈 맨 위의 유행 디저트 카드. 디저트마다 판매 매장 수를 보여 주고, 지역·상권은 메뉴 페이지에서 고른다.
export default function TrendingDesserts({ menus }: { menus: TrendingMenu[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {menus.map((menu) => (
        <li key={menu.slug}>
          <Link
            href={`/menus/${menu.slug}`}
            className="flex h-full min-h-28 flex-col gap-2 rounded-card border border-line bg-surface p-4 shadow-card transition-[box-shadow,border-color] duration-200 ease-out-soft hover:border-line-strong hover:shadow-card-hover lg:p-5"
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-heading font-bold text-ink [overflow-wrap:anywhere]">{menu.name}</span>
              <span className="shrink-0 text-caption text-ink-3 tabular-nums">{monthDay(menu.trendingAt)}부터</span>
            </span>
            <span
              className={`text-label font-semibold tabular-nums ${menu.storeCount > 0 ? "text-coral-ink" : "text-ink-3"}`}
            >
              {storeSummary(menu)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
