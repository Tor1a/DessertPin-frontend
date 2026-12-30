"use client";

import { useRef, useState, type ReactNode } from "react";
import KakaoMap from "@/app/_components/KakaoMap";
import StoreItem from "@/app/_components/StoreItem";
import { requestPosition } from "@/lib/geo";
import { PAGE_SIZE, countToShow } from "@/lib/pagedList";
import { FILTER_LABELS, availableModes, filterByModes, type FilterMode } from "@/lib/purchaseFilter";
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
  // 지도 핀이나 목록 카드로 고른 매장. 카드에 테두리를 두르고 지도에서 이름표를 진하게 칠한다.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modes, setModes] = useState<FilterMode[]>([]);
  // 매장이 많으면 목록은 조금씩 보여 준다. 지도 핀은 모두 그린다.
  const [limit, setLimit] = useState(PAGE_SIZE);
  // 위치를 기다리는 동안 다른 정렬을 누르면 늦게 온 결과를 버린다.
  const latestClick = useRef(0);

  async function selectSort(key: SortKey) {
    const click = ++latestClick.current;
    setGeoError(false);
    if (key !== "mine") {
      setSortKey(key);
      setLimit(PAGE_SIZE);
      return;
    }
    try {
      const position = await requestPosition(navigator.geolocation);
      if (click === latestClick.current) {
        setMyPos(position);
        setSortKey("mine");
        setLimit(PAGE_SIZE);
      }
    } catch {
      if (click === latestClick.current) {
        setGeoError(true);
      }
    }
  }

  const usedModes = availableModes(stores);
  // 매장이 하나뿐이거나 방식이 한 가지면 거를 것이 없다.
  const filterModes = stores.length >= 2 && usedModes.length >= 2 ? usedModes : [];
  // 지도 핀과 목록이 같은 결과를 쓴다.
  const { stores: shown, unknownExcluded } = filterByModes(stores, modes);

  function applyModes(next: FilterMode[]) {
    setModes(next);
    setLimit(PAGE_SIZE);
    if (!filterByModes(stores, next).stores.some((s) => s.storeId === selectedId)) {
      setSelectedId(null);
    }
  }

  function toggleMode(mode: FilterMode) {
    applyModes(modes.includes(mode) ? modes.filter((m) => m !== mode) : [...modes, mode]);
  }

  const pins = shown.map((s) => ({
    id: s.storeId,
    name: s.name,
    lat: s.lat,
    lng: s.lng,
    detail: storeModeLabels(s.offerings).join(" · ") || undefined,
  }));

  const sorted = sortStores(shown, sortKey, myPos);

  function selectPin(storeId: string) {
    setSelectedId(storeId);
    // 아직 펼치지 않은 매장이면 그 매장까지 펼친 뒤 그려지고 나서 옮긴다
    setLimit((current) => countToShow(current, sorted.findIndex((s) => s.storeId === storeId)));
    requestAnimationFrame(() => showStore(storeId));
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
      {filterModes.length > 0 && (
        <div role="group" aria-label="구매 방식" className="mt-3 flex flex-wrap gap-2">
          {filterModes.map((mode) => {
            const on = modes.includes(mode);
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={on}
                onClick={() => toggleMode(mode)}
                className={`inline-flex h-11 items-center rounded-chip border px-4 text-label font-semibold whitespace-nowrap transition-colors ${
                  on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
                }`}
              >
                {FILTER_LABELS[mode]}
              </button>
            );
          })}
        </div>
      )}
      <p role="status" className="text-caption text-ink-3 not-empty:mt-2">
        {unknownExcluded > 0 && `판매 방식을 확인하지 못한 매장 ${unknownExcluded}곳은 빠졌어요`}
      </p>
      <div className="group/browser mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
        <KakaoMap
          pins={pins}
          fallbackCenter={fallbackCenter}
          onPinClick={selectPin}
          selectedId={selectedId}
          className="h-60 w-full shrink-0 overflow-hidden rounded-card border border-line bg-map lg:sticky lg:top-24 lg:order-last lg:h-[min(680px,calc(100dvh-8rem))] lg:w-[55%]"
        />
        <div className="min-w-0 flex-1">
          {/* 지도가 없으면(키 없음·불러오기 실패) 목록이 전체 폭을 쓰고, 넓은 화면에서는 두 줄로 놓는다 */}
          <ul className="grid items-start gap-3 lg:grid-cols-2 lg:group-has-[[data-kakao-map]]/browser:grid-cols-1">
            {sorted.slice(0, limit).map((store) => (
              <StoreItem
                key={store.storeId}
                store={store}
                now={now}
                distanceText={sortDistanceText(store, sortKey, myPos)}
                selected={store.storeId === selectedId}
                onSelect={() => setSelectedId(store.storeId)}
              />
            ))}
          </ul>
          {sorted.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((current) => current + PAGE_SIZE)}
              className="mt-3 h-11 w-full rounded-chip border border-line-strong bg-surface text-label font-bold text-ink transition-colors hover:border-ink hover:bg-sunken"
            >
              더 보기 <span className="font-medium text-ink-3 tabular-nums">{sorted.length - limit}곳 남음</span>
            </button>
          )}
          {modes.length > 0 && shown.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-body font-bold text-ink">조건에 맞는 매장이 없어요</p>
              <button
                type="button"
                onClick={() => applyModes([])}
                className="h-11 rounded-chip border border-line-strong bg-surface px-5 text-label font-bold text-ink transition-colors hover:border-ink hover:bg-sunken"
              >
                필터 해제
              </button>
            </div>
          )}
          {children}
        </div>
      </div>
    </>
  );
}
