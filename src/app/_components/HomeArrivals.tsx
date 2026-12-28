"use client";

import Link from "next/link";
import { orderArrivals } from "@/lib/myArea";
import { monthDay } from "@/lib/publicFormat";
import type { AreaRef, HomeData } from "@/lib/types";
import EmptyNote from "./EmptyNote";
import MyAreaBadge from "./MyAreaBadge";
import { useMyArea } from "./useMyArea";

type Props = { arrivals: HomeData["arrivals"]; areas: AreaRef[] };

// 홈의 "새로 들어온 디저트". 내 동네 카드를 맨 앞으로 올리려고 클라이언트에서 그린다.
export default function HomeArrivals({ arrivals, areas }: Props) {
  const { myArea } = useMyArea(areas, { pruneInvalid: true });
  return (
    <section aria-labelledby="home-arrivals">
      <h2 id="home-arrivals" className="text-title font-bold text-ink">
        우리 동네에 새로 들어온 디저트
      </h2>
      <div className="mt-4">
        {arrivals.length === 0 ? (
          <EmptyNote compact title="아직 새로 들어온 판매처가 없어요" />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-4">
            {orderArrivals(arrivals, myArea?.slug ?? null).map(({ item: area, mine }) => (
              <article
                key={area.areaSlug}
                className="rounded-card border border-line bg-surface px-4 pt-4 pb-2 shadow-card"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-heading font-bold text-ink">{area.areaName}</h3>
                  {mine && <MyAreaBadge />}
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
                        <span className="text-caption text-pistachio-ink tabular-nums">
                          개인 매장 {entry.storeCount}곳 신규 확인
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
