"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { loadKakaoMaps, type KakaoCustomOverlay, type KakaoLatLng, type KakaoMapInstance, type KakaoMarker } from "@/lib/kakaoMap";
import { createPinLabel, labelVisible, setPinLabelState } from "@/lib/mapLabels";
import type { LatLng } from "@/lib/types";

export type MapPin = { id: string; name: string; lat: number; lng: number; detail?: string };

type Props = {
  pins: MapPin[];
  fallbackCenter: LatLng | null;
  // 핀이 없는 지도는 서버 컴포넌트에서 그리므로 함수를 넘길 수 없다.
  onPinClick?: (id: string) => void;
  // 고른 매장. 이름표를 진하게 칠하고 지도를 그 핀으로 옮긴다.
  selectedId?: string | null;
  // 지도 상자의 크기·위치. 지도를 못 그리면 상자째 빠지므로 빈 자리가 남지 않는다.
  className?: string;
};

type PinEntry = { position: KakaoLatLng; marker: KakaoMarker; overlay: KakaoCustomOverlay; label: HTMLElement };

const DEFAULT_CLASS = "h-60 w-full overflow-hidden rounded-card border border-line bg-map lg:h-80";

const APP_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY ?? "";

// 이름표는 핀 오른쪽 옆에 둔다. 왼쪽 가운데를 핀 끝에 맞추고 CSS로 핀 머리 옆까지 옮긴다.
const LABEL_X_ANCHOR = 0;
const LABEL_Y_ANCHOR = 0.5;
// 오른쪽 끝 핀의 이름표와 위쪽 끝 핀의 머리가 지도 밖으로 잘리지 않게 여백을 둔다.
const BOUNDS_PADDING = { top: 48, right: 120, bottom: 16, left: 24 };
const Z_NORMAL = 1;
const Z_SELECTED = 10;

export default function KakaoMap({ pins, fallbackCenter, onPinClick, selectedId = null, className = DEFAULT_CLASS }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<KakaoMapInstance | null>(null);
  const entriesRef = useRef(new Map<string, PinEntry>());
  const selectedRef = useRef<string | null>(selectedId);
  const [failed, setFailed] = useState(false);
  // 지도를 새로 그릴 때마다 늘려 고른 매장 표시를 다시 입힌다.
  const [drawn, setDrawn] = useState(0);
  const handlePinClick = useEffectEvent((id: string) => onPinClick?.(id));
  // 배열·객체가 새로 만들어져도 내용이 같으면 지도를 다시 그리지 않는다.
  const viewKey = JSON.stringify({ pins, fallbackCenter });
  const visible = APP_KEY !== "" && !failed && (pins.length > 0 || fallbackCenter !== null);

  function paintLabels() {
    const map = mapRef.current;
    if (!map) {
      return;
    }
    const level = map.getLevel();
    for (const [id, entry] of entriesRef.current) {
      const selected = id === selectedRef.current;
      setPinLabelState(entry.label, { selected, visible: labelVisible(level, selected) });
      entry.overlay.setZIndex(selected ? Z_SELECTED : Z_NORMAL);
      entry.marker.setZIndex(selected ? Z_SELECTED : Z_NORMAL);
    }
  }
  const repaint = useEffectEvent(paintLabels);

  useEffect(() => {
    const container = containerRef.current;
    if (!visible || !container) {
      return;
    }
    let cancelled = false;
    const view = JSON.parse(viewKey) as { pins: MapPin[]; fallbackCenter: LatLng | null };
    const entries = entriesRef.current;

    loadKakaoMaps(APP_KEY)
      .then((maps) => {
        if (cancelled) {
          return;
        }
        const first = view.pins[0] ?? view.fallbackCenter!;
        const map = new maps.Map(container, { center: new maps.LatLng(first.lat, first.lng), level: 5 });
        const bounds = new maps.LatLngBounds();
        for (const pin of view.pins) {
          const position = new maps.LatLng(pin.lat, pin.lng);
          bounds.extend(position);
          const marker = new maps.Marker({ map, position, title: pin.name });
          const label = createPinLabel(pin, () => handlePinClick(pin.id));
          const overlay = new maps.CustomOverlay({
            map,
            position,
            content: label,
            xAnchor: LABEL_X_ANCHOR,
            yAnchor: LABEL_Y_ANCHOR,
            zIndex: Z_NORMAL,
            clickable: true,
          });
          maps.event.addListener(marker, "click", () => handlePinClick(pin.id));
          entries.set(pin.id, { position, marker, overlay, label });
        }
        mapRef.current = map;
        maps.event.addListener(map, "zoom_changed", () => repaint());
        if (view.pins.length > 0) {
          map.setBounds(bounds, BOUNDS_PADDING.top, BOUNDS_PADDING.right, BOUNDS_PADDING.bottom, BOUNDS_PADDING.left);
        }
        setDrawn((n) => n + 1);
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });

    return () => {
      cancelled = true;
      mapRef.current = null;
      entries.clear();
      container.replaceChildren();
    };
  }, [visible, viewKey]);

  // 고른 매장이 바뀌면 이름표를 다시 칠하고 그 핀으로 지도를 옮긴다.
  useEffect(() => {
    selectedRef.current = selectedId;
    repaint();
    const entry = selectedId ? entriesRef.current.get(selectedId) : undefined;
    if (entry) {
      mapRef.current?.panTo(entry.position);
    }
  }, [selectedId, drawn]);

  if (!visible) {
    return null;
  }
  // 카카오 SDK가 지도 상자에 position: relative를 직접 넣으므로, 크기·sticky는 바깥 상자에 둔다.
  return (
    <div data-kakao-map="" className={className}>
      <div ref={containerRef} className="size-full" />
    </div>
  );
}
