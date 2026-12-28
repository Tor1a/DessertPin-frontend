"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { loadKakaoMaps, type KakaoInfoWindow } from "@/lib/kakaoMap";
import type { LatLng } from "@/lib/types";

export type MapPin = { id: string; name: string; lat: number; lng: number; detail?: string };

type Props = {
  pins: MapPin[];
  fallbackCenter: LatLng | null;
  // 핀이 없는 지도는 서버 컴포넌트에서 그리므로 함수를 넘길 수 없다.
  onPinClick?: (id: string) => void;
  // 지도 상자의 크기·위치. 지도를 못 그리면 상자째 빠지므로 빈 자리가 남지 않는다.
  className?: string;
};

const DEFAULT_CLASS = "h-60 w-full overflow-hidden rounded-card border border-line bg-map lg:h-80";

const APP_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY ?? "";

export default function KakaoMap({ pins, fallbackCenter, onPinClick, className = DEFAULT_CLASS }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const handlePinClick = useEffectEvent((id: string) => onPinClick?.(id));
  // 배열·객체가 새로 만들어져도 내용이 같으면 지도를 다시 그리지 않는다.
  const viewKey = JSON.stringify({ pins, fallbackCenter });
  const visible = APP_KEY !== "" && !failed && (pins.length > 0 || fallbackCenter !== null);

  useEffect(() => {
    const container = containerRef.current;
    if (!visible || !container) {
      return;
    }
    let cancelled = false;
    const view = JSON.parse(viewKey) as { pins: MapPin[]; fallbackCenter: LatLng | null };

    loadKakaoMaps(APP_KEY)
      .then((maps) => {
        if (cancelled) {
          return;
        }
        const first = view.pins[0] ?? view.fallbackCenter!;
        const map = new maps.Map(container, { center: new maps.LatLng(first.lat, first.lng), level: 5 });
        const bounds = new maps.LatLngBounds();
        let openWindow: KakaoInfoWindow | null = null;
        for (const pin of view.pins) {
          const position = new maps.LatLng(pin.lat, pin.lng);
          bounds.extend(position);
          const marker = new maps.Marker({ map, position, title: pin.name });
          maps.event.addListener(marker, "click", () => {
            // 매장 이름이 HTML로 해석되지 않게 textContent로만 넣는다.
            const content = document.createElement("div");
            for (const text of [pin.name, pin.detail]) {
              if (text) {
                const line = document.createElement("div");
                line.textContent = text;
                content.append(line);
              }
            }
            openWindow?.close();
            openWindow = new maps.InfoWindow({ content });
            openWindow.open(map, marker);
            handlePinClick(pin.id);
          });
        }
        if (view.pins.length > 0) {
          map.setBounds(bounds);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });

    return () => {
      cancelled = true;
      container.replaceChildren();
    };
  }, [visible, viewKey]);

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
