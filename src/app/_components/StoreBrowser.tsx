"use client";

import { useRef, useState, type ReactNode } from "react";
import KakaoMap from "@/app/_components/KakaoMap";
import StoreItem from "@/app/_components/StoreItem";
import { requestPosition } from "@/lib/geo";
import { storeModeLabels } from "@/lib/purchaseGuide";
import { sortDistanceText, sortStores, type SortKey } from "@/lib/storeSort";
import type { LatLng, PublicStore } from "@/lib/types";

const SORT_LABELS: Record<SortKey, string> = {
  published: "최근 등재 순",
  areaCenter: "상권 중심에서 가까운 순",
  mine: "내 위치에서 가까운 순",
};

type Props = {
  stores: PublicStore[];
  sortKeys: SortKey[];
  now: string;
  fallbackCenter: LatLng | null;
  // 목록 아래에 붙는 안내(체인 판매 안내 등)
  children?: ReactNode;
};

function showStore(storeId: string) {
  const item = document.getElementById(`store-${storeId}`);
  item?.scrollIntoView({ block: "center" });
  item?.focus({ preventScroll: true });
}

export default function StoreBrowser({ stores, sortKeys, now, fallbackCenter, children }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>(sortKeys[0]);
  const [myPos, setMyPos] = useState<LatLng | null>(null);
  const [geoError, setGeoError] = useState(false);
  // 지도 핀으로 고른 매장. 목록 카드에 테두리를 두른다.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 위치를 기다리는 동안 다른 정렬을 누르면 늦게 온 결과를 버린다.
  const latestClick = useRef(0);

  async function selectSort(key: SortKey) {
    const click = ++latestClick.current;
    setGeoError(false);
    if (key !== "mine") {
      setSortKey(key);
      return;
    }
    try {
      const position = await requestPosition(navigator.geolocation);
      if (click === latestClick.current) {
        setMyPos(position);
        setSortKey("mine");
      }
    } catch {
      if (click === latestClick.current) {
        setGeoError(true);
      }
    }
  }

  const pins = stores.map((s) => ({
    id: s.storeId,
    name: s.name,
    lat: s.lat,
    lng: s.lng,
    detail: storeModeLabels(s.offerings).join(" · ") || undefined,
  }));

  function selectPin(storeId: string) {
    setSelectedId(storeId);
    showStore(storeId);
  }

  return (
    <>
      <div className="-mx-4 border-b border-line px-4 lg:mx-0 lg:px-0">
        <div role="group" aria-label="정렬" className="no-scrollbar -mb-px flex gap-1 overflow-x-auto">
          {sortKeys.map((key) => {
            const on = key === sortKey;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                onClick={() => selectSort(key)}
                className={`relative h-11 shrink-0 rounded-control px-3 text-label focus-visible:-outline-offset-2 whitespace-nowrap transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-[2.5px] after:rounded-full after:transition-[background-color,transform] after:duration-200 after:content-[''] ${
                  on
                    ? "font-bold text-ink after:scale-x-100 after:bg-coral-ink"
                    : "font-medium text-ink-3 after:scale-x-0 after:bg-transparent hover:text-ink-2"
                }`}
              >
                {SORT_LABELS[key]}
              </button>
            );
          })}
        </div>
      </div>
      <p role="status" className="text-caption font-semibold text-coral-ink not-empty:mt-2">
        {geoError && "위치를 가져오지 못했어요"}
      </p>
      <div className="group/browser mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
        <KakaoMap
          pins={pins}
          fallbackCenter={fallbackCenter}
          onPinClick={selectPin}
          className="h-60 w-full shrink-0 overflow-hidden rounded-card border border-line bg-map lg:sticky lg:top-24 lg:order-last lg:h-[min(680px,calc(100dvh-8rem))] lg:w-[55%]"
        />
        <div className="min-w-0 flex-1">
          {/* 지도가 없으면(키 없음·불러오기 실패) 목록이 전체 폭을 쓰고, 넓은 화면에서는 두 줄로 놓는다 */}
          <ul className="grid items-start gap-3 lg:grid-cols-2 lg:group-has-[[data-kakao-map]]/browser:grid-cols-1">
            {sortStores(stores, sortKey, myPos).map((store) => (
              <StoreItem
                key={store.storeId}
                store={store}
                now={now}
                distanceText={sortDistanceText(store, sortKey, myPos)}
                selected={store.storeId === selectedId}
              />
            ))}
          </ul>
          {children}
        </div>
      </div>
    </>
  );
}
