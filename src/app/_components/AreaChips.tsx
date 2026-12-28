import Link from "next/link";
import type { AreaCount } from "@/lib/types";
import MyAreaBadge from "./MyAreaBadge";

type Props = {
  area: AreaCount;
  menuSlug: string;
  // 매장 수 뒤에 덧붙일 문구(예: "12월 20일 신규")
  suffix?: string | null;
  // 방문자가 고른 내 동네면 뱃지를 붙인다
  mine?: boolean;
};

// 상권 × 메뉴 페이지로 가는 칩. 메뉴 페이지와 판매처 없는 상권 화면이 함께 쓴다.
export default function AreaChip({ area, menuSlug, suffix, mine = false }: Props) {
  return (
    <Link
      href={`/${area.slug}/${menuSlug}`}
      className="inline-flex h-11 items-center gap-1.5 rounded-chip border border-line-strong bg-surface px-4 text-label font-semibold whitespace-nowrap text-ink transition-colors hover:border-ink hover:bg-sunken"
    >
      {area.name}{" "}
      {mine && (
        <>
          <MyAreaBadge />{" "}
        </>
      )}
      <span className="font-medium text-ink-3 tabular-nums">
        {area.storeCount}곳{suffix && ` · ${suffix}`}
      </span>
    </Link>
  );
}
