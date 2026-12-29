"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { readFavorites } from "@/lib/favorites";
import { slugKey, syncUpdates, updateLine, updatesHeadline, type UpdatesResponse } from "@/lib/updates";
import { useFavorites } from "./useFavorites";
import { useLastVisit } from "./useLastVisit";

const subscribe = () => () => {};

// 홈의 "내 관심". 방문자마다 달라 브라우저에서만 그린다.
export default function HomeFavorites() {
  // 서버 렌더와 하이드레이션에서는 저장 목록을 아직 몰라 false. 이때 안내를 보이면 저장한 사람에게 잘못 보인다.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const { menus, areas, prune } = useFavorites();
  const baseline = useLastVisit();
  const areaKey = slugKey(areas);
  const menuKey = slugKey(menus);
  const key = `${areaKey}|${menuKey}|${baseline ?? ""}`;
  const [result, setResult] = useState<{ key: string; data: UpdatesResponse | null } | null>(null);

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

  if (!mounted) return null;

  if (areas.length === 0) {
    return <p className="mt-3 text-caption text-ink-3">관심 상권을 저장하면 새 판매처를 알려 드려요</p>;
  }

  // 목록이 바뀐 뒤 새 응답이 오기 전이나 조회에 실패했을 때는 새 판매처 줄을 숨긴다
  const data = result?.key === key ? result.data : null;
  const headline = data && updatesHeadline(baseline, data.total);

  return (
    <section
      aria-labelledby="home-favorites"
      className="mt-5 max-w-2xl rounded-card border border-line bg-surface p-4 shadow-card"
    >
      <h2 id="home-favorites" className="text-heading font-bold text-ink">
        내 관심
      </h2>
      {headline && <p className="mt-2 text-label font-semibold text-ink-2 tabular-nums">{headline}</p>}
      {data && baseline && data.items.length > 0 && (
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
      {menus.length === 0 ? (
        <p className="mt-3 text-caption text-ink-3">메뉴 페이지에서 ☆를 눌러 관심 메뉴를 저장해 보세요</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {menus.map((menu) => (
            <li key={menu.slug} className="max-w-full">
              <Link
                href={`/menus/${menu.slug}`}
                className="inline-flex min-h-11 items-center rounded-chip border border-line-strong bg-surface px-4 text-label font-semibold text-ink transition-colors [overflow-wrap:anywhere] hover:border-ink hover:bg-sunken"
              >
                {menu.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
