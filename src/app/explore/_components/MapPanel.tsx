'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { DessertStore } from '../_data/stores';
import {
  clusterPoints,
  fitViewport,
  formatPrice,
  project,
  toScreen,
  viewportBounds,
  type Bounds,
  type LatLng,
  type Point,
  type Viewport,
} from '../_lib/explore';
import { StoreRow } from './StoreRow';
import { CloseIcon, HeartIcon, MinusIcon, NavigationIcon, PlusIcon, RefreshIcon } from './icons';

type Props = {
  stores: DessertStore[];
  selectedId: string | null;
  hoveredId: string | null;
  savedIds: ReadonlySet<string>;
  origin: LatLng;
  originLabel: string;
  distanceOf: (s: DessertStore) => number;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  onToggleSave: (id: string) => void;
  onResearch: (bounds: Bounds) => void;
  /** 이 값이 바뀌면 보이는 매장에 맞춰 지도를 다시 맞춘다 */
  fitKey: string;
  /** 선택 매장 팝업 카드를 지도 위에 띄울지 (모바일은 바텀시트가 대신한다) */
  showPopup: boolean;
  /** 아래쪽을 덮는 요소(바텀시트)의 높이. 컨트롤을 그 위로 올린다 */
  bottomInset?: number;
  className?: string;
};

type Camera = { center: Point; scale: number };

const MIN_SCALE = 0.6;
const MAX_SCALE = 12;
const CLUSTER_RADIUS = 46;

/* 지도 배경(시안용). 실제 서비스에서는 카카오·네이버 지도 SDK로 바꾼다. */
const RIVER: Point[] = [
  [126.86, 37.574], [126.89, 37.558], [126.915, 37.546], [126.94, 37.535], [126.962, 37.522],
  [126.985, 37.516], [127.005, 37.519], [127.025, 37.528], [127.045, 37.534], [127.065, 37.533],
  [127.085, 37.524], [127.105, 37.519], [127.135, 37.522],
].map(([lng, lat]) => project({ lat, lng }));

const STREAM: Point[] = [
  [127.068, 37.6], [127.063, 37.575], [127.058, 37.556], [127.05, 37.542], [127.043, 37.533],
].map(([lng, lat]) => project({ lat, lng }));

const ROADS: Point[][] = [
  [[126.9, 37.565], [126.96, 37.566], [127.0, 37.567], [127.04, 37.566], [127.1, 37.562]],
  [[126.92, 37.557], [126.96, 37.552], [126.99, 37.548], [127.03, 37.547], [127.07, 37.548], [127.11, 37.545]],
  [[126.95, 37.51], [127.0, 37.504], [127.04, 37.508], [127.08, 37.506], [127.12, 37.505]],
  [[126.985, 37.59], [126.99, 37.56], [127.0, 37.535], [127.02, 37.5]],
  [[127.04, 37.58], [127.045, 37.548], [127.035, 37.52], [127.03, 37.495]],
  [[126.925, 37.585], [126.925, 37.56], [126.93, 37.54]],
  [[127.09, 37.57], [127.085, 37.535], [127.1, 37.5]],
].map((line) => line.map(([lng, lat]) => project({ lat, lng })));

const PARKS = [
  { lat: 37.5444, lng: 127.0378, r: 18, name: '서울숲' },
  { lat: 37.5512, lng: 126.988, r: 26, name: '남산' },
  { lat: 37.5795, lng: 126.991, r: 14, name: '창덕궁' },
  { lat: 37.5133, lng: 127.102, r: 12, name: '석촌호수' },
].map((p) => ({ ...p, ...project(p) }));

const AREA_LABELS = [
  { name: '성수동', lat: 37.5485, lng: 127.054 },
  { name: '연남동', lat: 37.5665, lng: 126.92 },
  { name: '망원동', lat: 37.5585, lng: 126.9 },
  { name: '익선동', lat: 37.5765, lng: 126.987 },
  { name: '한남동', lat: 37.539, lng: 127.006 },
  { name: '압구정', lat: 37.524, lng: 127.032 },
  { name: '송리단길', lat: 37.505, lng: 127.11 },
  { name: '한강', lat: 37.524, lng: 126.968 },
].map((a) => ({ ...a, ...project(a) }));

const path = (pts: Point[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

export function MapPanel({
  stores,
  selectedId,
  hoveredId,
  savedIds,
  origin,
  originLabel,
  distanceOf,
  onSelect,
  onHover,
  onToggleSave,
  onResearch,
  fitKey,
  showPopup,
  bottomInset = 0,
  className = '',
}: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  /** 사용자가 직접 옮긴 카메라. key가 지금 fitKey와 다르면 무시하고 자동 맞춤을 쓴다 */
  const [cam, setCam] = useState<({ key: string } & Camera) | null>(null);
  const [movedKey, setMovedKey] = useState<string | null>(null);
  const [followed, setFollowed] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; center: Point; travelled: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  /* 크기 추적 */
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* 필터 조건이 바뀌거나 처음 보일 때는 결과에 맞춰 지도를 맞춘다.
     지도 범위 재검색으로 매장이 줄어든 경우(fitKey 그대로)에는 다시 맞추지 않는다. */
  const fitSig = `${fitKey}|${size.width}x${size.height}`;
  const [fit, setFit] = useState<{ sig: string; cam: Camera } | null>(null);
  if (size.width > 0 && size.height > 0 && fit?.sig !== fitSig) {
    setFit({ sig: fitSig, cam: fitViewport(stores.map(project), size.width, size.height, size.width < 640 ? 40 : 72, 5) });
  }
  const fitted = fit?.sig === fitSig ? fit.cam : null;

  const view: Camera | null = cam && cam.key === fitKey ? cam : fitted;
  const viewport: Viewport | null = useMemo(() => (view ? { ...view, ...size } : null), [view, size]);
  const moved = movedKey === fitKey;
  const setView = (next: Camera, markMoved = true) => {
    setCam({ key: fitKey, ...next });
    if (markMoved) setMovedKey(fitKey);
  };

  /* 목록에서 고른 매장이 화면 밖이면 그쪽으로 옮긴다 (선택이 바뀐 렌더에서 한 번) */
  if (selectedId !== followed) {
    setFollowed(selectedId);
    const target = selectedId ? stores.find((x) => x.id === selectedId) : undefined;
    if (target && viewport) {
      const p = toScreen(project(target), viewport);
      const pad = 80;
      if (p.x < pad || p.x > size.width - pad || p.y < pad + 120 || p.y > size.height - pad - bottomInset) {
        const w = project(target);
        setView({ scale: viewport.scale, center: { x: w.x, y: w.y + (bottomInset / 2 - 60) / viewport.scale } }, false);
      }
    }
  }

  /* 화면 좌표 + 클러스터. 선택된 매장은 묶지 않고 늘 따로 보인다 */
  const { clusters, selected } = useMemo(() => {
    if (!viewport) return { clusters: [], selected: null };
    const pts = stores.map((s) => ({ id: s.id, ...toScreen(project(s), viewport) }));
    const sel = pts.find((p) => p.id === selectedId) ?? null;
    return { clusters: clusterPoints(pts.filter((p) => p.id !== selectedId), CLUSTER_RADIUS), selected: sel };
  }, [stores, viewport, selectedId]);

  const byId = useMemo(() => new Map(stores.map((s) => [s.id, s])), [stores]);

  const zoomTo = (factor: number, anchor?: Point) => {
    if (!view) return;
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale * factor));
    if (!anchor) return setView({ ...view, scale });
    // 앵커(화면 좌표) 아래 지점이 그대로 있도록 중심을 보정
    const wx = view.center.x + (anchor.x - size.width / 2) / view.scale;
    const wy = view.center.y + (anchor.y - size.height / 2) / view.scale;
    setView({
      scale,
      center: { x: wx - (anchor.x - size.width / 2) / scale, y: wy - (anchor.y - size.height / 2) / scale },
    });
  };

  /* 드래그로 지도 옮기기 */
  const onPointerDown = (e: React.PointerEvent) => {
    if (!view || e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, center: view.center, travelled: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.travelled = Math.max(d.travelled, Math.hypot(dx, dy));
    if (d.travelled < 4) return;
    if (!dragging) setDragging(true);
    if (view) setView({ scale: view.scale, center: { x: d.center.x - dx / view.scale, y: d.center.y - dy / view.scale } });
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d) return;
    if (d.travelled < 4) onSelect(null); // 빈 곳을 탭하면 선택 해제
  };

  const selectedStore = selectedId ? byId.get(selectedId) : undefined;
  const originPt = viewport ? toScreen(project(origin), viewport) : null;
  const t = viewport
    ? `translate(${size.width / 2 - viewport.center.x * viewport.scale} ${size.height / 2 - viewport.center.y * viewport.scale}) scale(${viewport.scale})`
    : undefined;
  const s = viewport?.scale ?? 1;

  return (
    <div
      ref={boxRef}
      role="region"
      aria-label="디저트 매장 지도"
      className={`relative isolate overflow-hidden bg-map select-none ${className}`}
    >
      <p className="sr-only" aria-live="polite">
        지도에 매장 {stores.length}곳이 표시되어 있습니다. 같은 매장 목록을 지도 옆 목록에서 볼 수 있습니다.
      </p>

      {/* 배경 + 드래그 영역 */}
      <div
        className={`absolute inset-0 touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(e) => {
          const r = boxRef.current!.getBoundingClientRect();
          zoomTo(1.8, { x: e.clientX - r.left, y: e.clientY - r.top });
        }}
      >
        <svg width="100%" height="100%" aria-hidden="true">
          <defs>
            <pattern id="dp-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M28 0H0V28" fill="none" stroke="#e6ded3" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dp-grid)" />
          {t && (
            <g transform={t}>
              {PARKS.map((p) => (
                <circle key={p.name} cx={p.x} cy={p.y} r={p.r} fill="#dcebd2" />
              ))}
              {ROADS.map((r, i) => (
                <path key={i} d={path(r)} fill="none" stroke="#ffffff" strokeWidth={6 / Math.sqrt(s)} strokeLinecap="round" strokeLinejoin="round" />
              ))}
              <path d={path(STREAM)} fill="none" stroke="#cfe0ea" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
              <path d={path(RIVER)} fill="none" stroke="#cfe0ea" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
              {AREA_LABELS.map((a) => (
                <text
                  key={a.name}
                  x={a.x}
                  y={a.y}
                  textAnchor="middle"
                  fontSize={12 / s}
                  fontWeight={600}
                  fill={a.name === '한강' ? '#7d9db0' : '#a69584'}
                  style={{ letterSpacing: '-0.02em' }}
                >
                  {a.name}
                </text>
              ))}
              {s > 2.2 &&
                PARKS.map((p) => (
                  <text key={p.name} x={p.x} y={p.y + 4 / s} textAnchor="middle" fontSize={11 / s} fill="#6f9a5e">
                    {p.name}
                  </text>
                ))}
            </g>
          )}
        </svg>
      </div>

      {/* 내 위치 */}
      {originPt && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
          style={{ left: originPt.x, top: originPt.y }}
        >
          <span className="relative grid size-5 place-items-center">
            <span className="absolute inset-[-10px] rounded-full bg-[#3b82f6]/15 motion-safe:animate-pulse" />
            <span className="size-4 rounded-full border-[3px] border-white bg-[#2f6fe0] shadow-badge" />
          </span>
          <span className="sr-only">{originLabel} (내 위치)</span>
        </div>
      )}

      {/* 핀·클러스터 */}
      {clusters.map((c) =>
        c.ids.length > 1 ? (
          <button
            key={c.key}
            type="button"
            onClick={() => zoomTo(2.2, { x: c.x, y: c.y })}
            aria-label={`매장 ${c.ids.length}곳 묶음, 눌러서 확대`}
            className={`absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ink font-bold text-white tabular-nums shadow-float transition-[transform,box-shadow] duration-150 hover:scale-110 ${
              hoveredId && c.ids.includes(hoveredId) ? 'z-30 scale-110 ring-4 ring-coral' : 'z-20 ring-4 ring-ink/15'
            }`}
            style={{ left: c.x, top: c.y, width: 36 + Math.min(c.ids.length, 8) * 2, height: 36 + Math.min(c.ids.length, 8) * 2 }}
          >
            {c.ids.length}
          </button>
        ) : (
          <PricePin
            key={c.key}
            store={byId.get(c.ids[0])!}
            x={c.x}
            y={c.y}
            state={hoveredId === c.ids[0] ? 'hover' : 'idle'}
            saved={savedIds.has(c.ids[0])}
            onSelect={onSelect}
            onHover={onHover}
          />
        ),
      )}
      {selected && selectedStore && (
        <PricePin
          store={selectedStore}
          x={selected.x}
          y={selected.y}
          state="selected"
          saved={savedIds.has(selectedStore.id)}
          onSelect={onSelect}
          onHover={onHover}
        />
      )}

      {/* 선택 매장 팝업 카드 */}
      {showPopup && selected && selectedStore && (
        <PopupCard
          store={selectedStore}
          anchor={selected}
          box={size}
          saved={savedIds.has(selectedStore.id)}
          distance={distanceOf(selectedStore)}
          onClose={() => onSelect(null)}
          onToggleSave={onToggleSave}
        />
      )}

      {/* 현 지도에서 재검색 */}
      <div className="pointer-events-none absolute inset-x-0 top-4 z-40 flex justify-center">
        <button
          type="button"
          onClick={() => {
            if (!viewport) return;
            onResearch(viewportBounds(viewport));
            setMovedKey(null);
          }}
          tabIndex={moved ? 0 : -1}
          aria-hidden={!moved}
          className={`pointer-events-auto flex h-11 items-center gap-2 rounded-chip bg-surface px-5 text-label font-bold text-ink shadow-float ring-1 ring-line transition-[opacity,transform] duration-200 ease-out-soft hover:bg-cream ${
            moved ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 opacity-0'
          }`}
        >
          <RefreshIcon size={17} className="text-coral-ink" />현 지도에서 재검색
        </button>
      </div>

      {/* 확대·축소 */}
      <div
        className="absolute right-3 z-30 flex flex-col overflow-hidden rounded-control bg-surface shadow-float ring-1 ring-line transition-[bottom] duration-300 ease-out-soft"
        style={{ bottom: bottomInset + 16 }}
      >
        <button type="button" onClick={() => zoomTo(1.6)} aria-label="지도 확대" className="grid size-11 place-items-center text-ink hover:bg-sunken">
          <PlusIcon size={18} />
        </button>
        <span className="mx-2 h-px bg-line" aria-hidden="true" />
        <button type="button" onClick={() => zoomTo(1 / 1.6)} aria-label="지도 축소" className="grid size-11 place-items-center text-ink hover:bg-sunken">
          <MinusIcon size={18} />
        </button>
      </div>

      {/* 범례: 색에만 기대지 않도록 모양·글자로도 구분 */}
      <div
        className="absolute left-3 z-30 hidden items-center gap-3.5 rounded-control bg-surface px-3 py-2 text-caption font-semibold text-ink shadow-float ring-1 ring-line-strong sm:flex"
        style={{ bottom: bottomInset + 16 }}
      >
        <span className="text-micro font-bold text-ink-2">핀 = 대표 메뉴 가격</span>
        <span className="h-4 w-px bg-line-strong" aria-hidden="true" />
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex h-6 items-center gap-1 rounded-chip border border-line-strong bg-surface px-2 text-micro font-bold text-ink tabular-nums" aria-hidden="true">
            <span className="size-1.5 rounded-full bg-coral" />
            6,800원
          </span>
          판매중
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex h-6 items-center rounded-chip border border-dashed border-ink-3 bg-surface px-2 text-micro font-bold text-ink-3 line-through decoration-2 decoration-ink-3/70 tabular-nums" aria-hidden="true">
            4,500원
          </span>
          품절
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="grid size-6 place-items-center rounded-full bg-ink text-micro font-bold text-white" aria-hidden="true">
            3
          </span>
          매장 묶음
        </span>
      </div>
    </div>
  );
}

function PricePin({
  store,
  x,
  y,
  state,
  saved,
  onSelect,
  onHover,
}: {
  store: DessertStore;
  x: number;
  y: number;
  state: 'idle' | 'hover' | 'selected';
  saved: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const soldOut = store.stock === 'SOLD_OUT';
  const tone =
    state === 'selected'
      ? 'bg-coral-ink text-white border-coral-ink'
      : state === 'hover'
        ? 'bg-ink text-white border-ink'
        : soldOut
          ? 'bg-surface text-ink-3 border-ink-3 border-dashed'
          : 'bg-surface text-ink border-line-strong';
  const tail =
    state === 'selected' ? 'border-t-coral-ink' : state === 'hover' ? 'border-t-ink' : soldOut ? 'border-t-ink-3' : 'border-t-surface';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(store.id);
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseEnter={() => onHover(store.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(store.id)}
      onBlur={() => onHover(null)}
      aria-pressed={state === 'selected'}
      aria-label={`${store.name}, ${store.menu.name} ${formatPrice(store.menu.price)}${soldOut ? ', 오늘 품절' : ''}`}
      className={`absolute flex -translate-x-1/2 -translate-y-full flex-col items-center pb-0.5 transition-transform duration-150 ease-out-soft ${
        state === 'idle' ? 'z-20 hover:scale-105' : 'z-30 scale-110'
      }`}
      style={{ left: x, top: y }}
    >
      <span
        className={`flex h-8 items-center gap-1 rounded-chip border px-2.5 text-caption font-bold whitespace-nowrap tabular-nums shadow-card-hover ${tone}`}
      >
        {!soldOut && (
          <span className={`size-1.5 rounded-full ${state === 'idle' ? 'bg-coral' : 'bg-white'}`} aria-hidden="true" />
        )}
        {state === 'selected' && <span className="max-w-[8rem] truncate">{store.name}</span>}
        <span className={soldOut ? `line-through decoration-2 ${state === 'idle' ? 'decoration-ink-3/70' : 'decoration-white/70'}` : ''}>
          {formatPrice(store.menu.price)}
        </span>
        {saved && <HeartIcon size={12} filled className={state === 'idle' ? 'text-coral' : 'text-white'} />}
      </span>
      <span className={`-mt-px size-0 border-x-[6px] border-t-[7px] border-x-transparent ${tail}`} aria-hidden="true" />
    </button>
  );
}

function PopupCard({
  store,
  anchor,
  box,
  saved,
  distance,
  onClose,
  onToggleSave,
}: {
  store: DessertStore;
  anchor: Point;
  box: { width: number; height: number };
  saved: boolean;
  distance: number;
  onClose: () => void;
  onToggleSave: (id: string) => void;
}) {
  const W = 340;
  const H = 196;
  const left = Math.min(Math.max(anchor.x - W / 2, 12), box.width - W - 12);
  // 핀 위에 둘 자리가 없으면 아래로
  const above = anchor.y - 52 - H > 12;
  const top = above ? anchor.y - 52 - H : anchor.y + 14;
  const directions = `https://map.kakao.com/link/to/${encodeURIComponent(store.name)},${store.lat},${store.lng}`;

  return (
    <div
      role="dialog"
      aria-label={`${store.name} 요약`}
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute z-50 rounded-card border border-line bg-surface p-3 shadow-float motion-safe:animate-[dp-pop_180ms_cubic-bezier(0.22,1,0.36,1)]"
      style={{ left, top, width: W }}
    >
      <StoreRow store={store} distance={distance} saved={saved} onToggleSave={onToggleSave} />
      <div className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2">
        <a
          href={`#store-${store.id}`}
          className="grid h-11 place-items-center rounded-control bg-ink text-label font-bold text-white transition-colors hover:bg-ink-2"
        >
          상세 보기
        </a>
        <a
          href={directions}
          target="_blank"
          rel="noreferrer"
          className="flex h-11 items-center justify-center gap-1.5 rounded-control border border-line-strong text-label font-bold text-ink transition-colors hover:bg-sunken"
        >
          <NavigationIcon size={16} />
          길찾기
        </a>
        <button
          type="button"
          onClick={onClose}
          aria-label="요약 닫기"
          className="grid size-11 place-items-center rounded-control text-ink-3 hover:bg-sunken hover:text-ink"
        >
          <CloseIcon size={18} />
        </button>
      </div>
    </div>
  );
}
