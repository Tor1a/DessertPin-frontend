"use client";

import { useRef, useState } from "react";
import KakaoMap from "@/app/_components/KakaoMap";
import StoreItem from "@/app/_components/StoreItem";
import { requestPosition } from "@/lib/geo";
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
};

function showStore(storeId: string) {
  const item = document.getElementById(`store-${storeId}`);
  item?.scrollIntoView({ block: "center" });
  item?.focus({ preventScroll: true });
}

export default function StoreBrowser({ stores, sortKeys, now, fallbackCenter }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>(sortKeys[0]);
  const [myPos, setMyPos] = useState<LatLng | null>(null);
  const [geoError, setGeoError] = useState(false);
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

  const pins = stores.map((s) => ({ id: s.storeId, name: s.name, lat: s.lat, lng: s.lng }));

  return (
    <>
      <p>
        {sortKeys.map((key) => (
          <button key={key} type="button" aria-pressed={key === sortKey} onClick={() => selectSort(key)}>
            {SORT_LABELS[key]}
          </button>
        ))}
      </p>
      <p role="status">{geoError && "위치를 가져오지 못했어요"}</p>
      <KakaoMap pins={pins} fallbackCenter={fallbackCenter} onPinClick={showStore} />
      <ul>
        {sortStores(stores, sortKey, myPos).map((store) => (
          <StoreItem
            key={store.storeId}
            store={store}
            now={now}
            distanceText={sortDistanceText(store, sortKey, myPos)}
          />
        ))}
      </ul>
    </>
  );
}
