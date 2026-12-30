"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { readFavorites } from "@/lib/favorites";
import { moreButtonLabel, newsView } from "@/lib/homeNews";
import { monthDay } from "@/lib/publicFormat";
import type { HomeData } from "@/lib/types";
import { slugKey, syncUpdates, updateLine, updatesHeadline, type UpdatesResponse } from "@/lib/updates";
import MyAreaBadge from "./MyAreaBadge";
import { useFavorites } from "./useFavorites";
import { useLastVisit } from "./useLastVisit";
import { useMounted } from "./useMounted";

// fallback은 섹션에 보일 것이 없을 때 대신 그린다
type Props = { arrivals: HomeData["arrivals"]; hasAreas: boolean; fallback: ReactNode };

// 홈의 "우리 동네 새 소식". 관심 상권의 카드만 보이고, 관심 상권이 없으면 카드 없이 상권 저장을 안내한다.
// 서버와 하이드레이션에서는 저장값이 비어 있어 카드 없이 그리고, 저장값을 읽은 뒤 카드를 채운다.
export default function HomeNews({ arrivals, hasAreas, fallback }: Props) {
  const mounted = useMounted();
  const { menus, areas, defaultArea, prune } = useFavorites();
  const baseline = useLastVisit();
  // 상권 목록을 받지 못했으면 새 판매처를 조회하지 않는다
  const areaKey = hasAreas ? slugKey(areas) : "";
  const menuKey = slugKey(menus);
  const key = `${areaKey}|${menuKey}|${baseline ?? ""}`;
  const [result, setResult] = useState<{ key: string; data: UpdatesResponse | null } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const revealedRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!areaKey) return;
    let stale = false;
    syncUpdates(areaKey.split(","), menuKey ? menuKey.split(",") : [], baseline, readFavorites, prune).then((data) => {
      if (!stale) setResult({ key, data });
    });
    return () => {
      stale = true;
    };
  }, [areaKey, menuKey, baseline, key, prune]);

  // 누른 펼침 버튼이 사라지므로 키보드 위치를 새로 보인 첫 카드로 옮긴다
  useEffect(() => {
    if (expanded) revealedRef.current?.focus();
  }, [expanded]);

  // 목록이 바뀐 뒤 새 응답이 오기 전이나 조회에 실패했을 때는 새 판매처 줄을 숨긴다
  const data = areaKey && result?.key === key ? result.data : null;
  const headline = data && updatesHeadline(baseline, data.total);
  const view = newsView(arrivals, areas.map((a) => a.slug), expanded, headline);
  if (!view) return fallback;
  const { cards, mineCount, hiddenCount } = view;

  return (
    <section aria-labelledby="home-news">
      <h2 id="home-news" className="text-title font-bold text-ink">
        우리 동네 새 소식
      </h2>
      {headline && (
        <div className="mt-4 max-w-2xl rounded-card border border-line bg-surface p-4 shadow-card">
          <p className="text-label font-semibold text-ink-2 tabular-nums">{headline}</p>
          {data && data.items.length > 0 && (
            <ul className="mt-1 divide-y divide-line">
              {data.items.map((item) => (
                <li key={`${item.areaSlug}/${item.menuSlug}`}>
                  <Link
                    href={`/${item.areaSlug}/${item.menuSlug}`}
                    className="-mx-2 flex min-h-12 items-center rounded-control px-2 py-3 font-semibold text-ink tabular-nums transition-colors [overflow-wrap:anywhere] hover:bg-sunken"
                  >
                    {updateLine(item)}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {cards.length > 0 && (
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {cards.map((area, index) => (
            <article key={area.areaSlug} className="rounded-card border border-line bg-surface px-4 pt-4 pb-2 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  ref={expanded && index === mineCount ? revealedRef : undefined}
                  tabIndex={expanded && index === mineCount ? -1 : undefined}
                  className="text-heading font-bold text-ink"
                >
                  {area.areaName}
                </h3>
                {area.areaSlug === defaultArea?.slug && <MyAreaBadge />}
              </div>
              <ul className="mt-2 divide-y divide-line">
                {area.entries.map((entry) => (
                  <li key={`${entry.date}/${entry.menuSlug}`}>
                    <Link
                      href={`/${area.areaSlug}/${entry.menuSlug}`}
                      className="-mx-2 flex min-h-12 flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-control px-2 py-3 transition-colors hover:bg-sunken"
                    >
                      <span className="w-[4.75rem] shrink-0 text-caption whitespace-nowrap text-ink-3 tabular-nums">
                        {monthDay(entry.date)}
                      </span>{" "}
                      <span className="min-w-0 flex-1 font-semibold text-ink [overflow-wrap:anywhere]">{entry.menuName}</span>{" "}
                      <span className="text-caption text-pistachio-ink tabular-nums">개인 매장 {entry.storeCount}곳 신규 확인</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-3 inline-flex min-h-11 items-center rounded-chip border border-line-strong bg-surface px-4 text-label font-semibold text-ink transition-colors hover:border-ink hover:bg-sunken"
        >
          {moreButtonLabel(hiddenCount)}
        </button>
      )}
      {mounted && hasAreas && areas.length === 0 && (
        <p className="mt-3 text-caption text-ink-3">관심 상권을 저장하면 새 판매처를 알려 드려요</p>
      )}
    </section>
  );
}
