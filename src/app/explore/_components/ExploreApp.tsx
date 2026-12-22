'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { PLACES, STORES, TREND_TAGS, type DessertStore, type TrendTag } from '../_data/stores';
import {
  SORT_LABELS,
  distanceMeters,
  filterStores,
  sortStores,
  type Bounds,
  type LatLng,
  type SortKey,
} from '../_lib/explore';
import { BottomSheet, type SheetSnap } from './BottomSheet';
import { EmptyState } from './EmptyState';
import { FilterBar } from './FilterBar';
import { Header } from './Header';
import { ListIcon, MapIcon, CloseIcon } from './icons';
import { MapPanel } from './MapPanel';
import { StoreCard, StoreCardSkeleton } from './StoreCard';
import { StoreRow } from './StoreRow';

/** 시안 확인용 강제 상태: /explore?state=loading 또는 ?state=empty */
export type PreviewState = 'loading' | 'empty' | null;

const SAVED_KEY = 'dessertpin:saved';
const DEFAULT_SAVED = ['matcha-stand', 'towel-crepe-hannam'];

/* 저장 목록: 브라우저 localStorage에 두고 useSyncExternalStore로 읽는다 */
const savedStore = (() => {
  const listeners = new Set<() => void>();
  const serverSnapshot: ReadonlySet<string> = new Set(DEFAULT_SAVED);
  let cache: ReadonlySet<string> | null = null;
  const read = (): ReadonlySet<string> => {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      cache = new Set(raw ? (JSON.parse(raw) as string[]) : DEFAULT_SAVED);
    } catch {
      cache = serverSnapshot;
    }
    return cache;
  };
  return {
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getSnapshot: read,
    getServerSnapshot: () => serverSnapshot,
    toggle(id: string) {
      const next = new Set(read());
      if (next.has(id)) next.delete(id);
      else next.add(id);
      cache = next;
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify([...next]));
      } catch {
        /* 저장소를 못 써도 이번 방문 동안은 유지 */
      }
      listeners.forEach((fn) => fn());
    },
  };
})();
const FAKE_LATENCY = 650;

export function ExploreApp({ preview }: { preview: PreviewState }) {
  /* 검색·필터 */
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<TrendTag | null>(null);
  const [openNow, setOpenNow] = useState(false);
  const [takeout, setTakeout] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [sort, setSort] = useState<SortKey>('distance');

  /* 위치 */
  const [place, setPlace] = useState<{ id: string; label: string } & LatLng>(PLACES[0]);
  const [locating, setLocating] = useState(false);

  /* 선택·저장 */
  const [pickedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const savedIds = useSyncExternalStore(savedStore.subscribe, savedStore.getSnapshot, savedStore.getServerSnapshot);

  /* 화면 상태 */
  const [loading, setLoading] = useState(true);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('peek');
  const [toast, setToast] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  /* 첫 로드: 실제로는 API 응답을 기다리는 자리 */
  useEffect(() => {
    if (preview === 'loading') return;
    const t = setTimeout(() => setLoading(false), FAKE_LATENCY);
    return () => clearTimeout(t);
  }, [preview]);

  const toggleSave = useCallback((id: string) => savedStore.toggle(id), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const distanceOf = useCallback((s: DessertStore) => distanceMeters(place, s), [place]);

  const visible = useMemo(() => {
    if (preview === 'empty') return [];
    const filtered = filterStores(STORES, { query, tag, openNow, takeout, savedOnly, savedIds, bounds });
    return sortStores(filtered, sort, place);
  }, [preview, query, tag, openNow, takeout, savedOnly, savedIds, bounds, sort, place]);

  // 지도는 지도 범위 재검색 결과가 아니라 필터 조건이 바뀔 때만 다시 맞춘다
  const fitKey = JSON.stringify([query, tag, openNow, takeout, savedOnly, preview]);

  /* 고른 매장이 필터 결과에서 빠지면 선택이 없는 것으로 본다 */
  const selectedId = pickedId && visible.some((s) => s.id === pickedId) ? pickedId : null;

  /* 지도에서 고르면 목록의 해당 카드로 스크롤 */
  const selectFromMap = useCallback((id: string | null) => {
    setSelectedId(id);
    if (!id) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() =>
      document.getElementById(`store-${id}`)?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }),
    );
  }, []);

  /* 목록 카드를 고르면: 데스크톱은 지도 핀 강조, 모바일은 지도로 넘어가 시트에 띄운다 */
  const selectFromList = useCallback((id: string) => {
    setSelectedId((cur) => (cur === id && window.matchMedia('(min-width: 1024px)').matches ? null : id));
    if (!window.matchMedia('(min-width: 1024px)').matches) {
      setMobileView('map');
      setSheetSnap('peek');
    }
  }, []);

  const runSearch = useCallback((next: Bounds | null) => {
    setBounds(next);
    setLoading(true);
    listRef.current?.scrollTo({ top: 0 });
    setTimeout(() => setLoading(false), FAKE_LATENCY);
  }, []);

  const resetAll = () => {
    setQuery('');
    setTag(null);
    setOpenNow(false);
    setTakeout(false);
    setSavedOnly(false);
    setBounds(null);
  };

  const useCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setToast('이 브라우저에서는 위치를 쓸 수 없어요');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPlace({ id: 'current', label: '현재 위치', lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSort('distance');
        setLocating(false);
      },
      () => {
        setLocating(false);
        setToast('위치 권한이 없어 기준 위치를 바꾸지 못했어요');
      },
      { timeout: 8000 },
    );
  };

  const showSkeleton = loading || preview === 'loading';
  const selectedStore = selectedId ? visible.find((s) => s.id === selectedId) : undefined;
  // 모바일 시트가 지도를 덮는 높이: 선택 매장이 있으면 카드가 보일 만큼, 없으면 손잡이와 요약 줄만
  const sheetPeek = selectedStore && sheetSnap === 'peek' ? 268 : 84;
  const filtersActive = Boolean(query || tag || openNow || takeout || savedOnly || bounds);

  const empty = (
    <EmptyState
      title={savedOnly && savedIds.size === 0 ? '아직 저장한 매장이 없어요' : '조건에 맞는 매장이 없어요'}
      description={
        bounds
          ? '이 지도 범위에는 조건에 맞는 매장이 없어요. 지도를 넓히거나 범위를 해제해 보세요.'
          : '검색어나 키워드를 바꿔 보세요. 품절된 메뉴도 함께 보여 드리고 있어요.'
      }
      actions={[
        { label: '필터 모두 해제', onClick: resetAll, primary: true },
        ...(bounds ? [{ label: '지도 범위 해제', onClick: () => runSearch(null) }] : []),
      ]}
    />
  );

  /* 목록 상단: 결과 수 + 정렬 */
  const listHeader = (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div>
        <h1 className="text-display font-extrabold text-ink lg:text-[2rem]">
          {tag ? `#${tag}` : query ? `‘${query}’` : '지금 뜨는 디저트'}
        </h1>
        <p className="mt-1 text-caption text-ink-2" role="status" aria-live="polite">
          {showSkeleton ? (
            '매장을 찾고 있어요…'
          ) : (
            <>
              <span className="font-semibold text-ink">{place.label}</span> 기준 ·{' '}
              <span className="font-semibold text-ink tabular-nums">{visible.length}</span>곳
              {visible.length > 0 && (
                <>
                  {' '}
                  · 판매중{' '}
                  <span className="tabular-nums">{visible.filter((s) => s.stock !== 'SOLD_OUT').length}</span>곳
                </>
              )}
            </>
          )}
        </p>
      </div>
      <div role="radiogroup" aria-label="정렬" className="flex gap-1 border-b border-line">
        {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => {
          const on = sort === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setSort(key)}
              className={`relative -mb-px h-11 px-3 text-label whitespace-nowrap transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-[2.5px] after:rounded-full after:transition-[background-color,transform] after:duration-200 after:content-[''] ${
                on
                  ? 'font-bold text-ink after:scale-x-100 after:bg-coral-ink'
                  : 'font-medium text-ink-3 after:scale-x-0 after:bg-transparent hover:text-ink-2'
              }`}
            >
              {SORT_LABELS[key]}
            </button>
          );
        })}
      </div>
      {bounds && (
        <button
          type="button"
          onClick={() => runSearch(null)}
          className="inline-flex h-8 items-center gap-1.5 rounded-chip bg-coral-soft pr-2 pl-3 text-caption font-semibold text-coral-ink"
        >
          현 지도 범위에서 찾는 중
          <CloseIcon size={14} strokeWidth={2.4} />
          <span className="sr-only">범위 해제</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="dp-root flex h-dvh w-full flex-col">
      <Header
        query={query}
        onQueryChange={setQuery}
        places={PLACES}
        placeId={place.id}
        placeLabel={place.label}
        onPickPlace={(p) => setPlace(p)}
        onUseCurrentLocation={useCurrentLocation}
        locating={locating}
        savedCount={savedIds.size}
        savedOnly={savedOnly}
        onToggleSavedOnly={() => setSavedOnly((v) => !v)}
      />
      <div className="shrink-0 border-b border-line bg-cream">
        <div className="mx-auto max-w-[1680px]">
          <FilterBar
            tags={TREND_TAGS}
            activeTag={tag}
            onTag={setTag}
            openNow={openNow}
            onOpenNow={() => setOpenNow((v) => !v)}
            takeout={takeout}
            onTakeout={() => setTakeout((v) => !v)}
          />
        </div>
      </div>

      <main className="relative mx-auto flex min-h-0 overflow-hidden w-full max-w-[1680px] flex-1">
        {/* ───── 목록 (데스크톱 45%, 모바일 목록 모드) ───── */}
        <section
          ref={listRef}
          aria-label="매장 목록"
          className={`${mobileView === 'list' ? 'block' : 'hidden'} w-full overflow-y-auto overscroll-contain px-4 pt-5 pb-28 lg:block lg:w-[45%] lg:px-6 lg:pb-10`}
        >
          {listHeader}
          <div className="mt-5">
            {showSkeleton ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {Array.from({ length: 6 }, (_, i) => (
                  <StoreCardSkeleton key={i} />
                ))}
              </div>
            ) : visible.length === 0 ? (
              empty
            ) : (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {visible.map((s, i) => (
                  <li key={s.id} id={`store-${s.id}`} className="scroll-mt-4">
                    <StoreCard
                      store={s}
                      distance={distanceOf(s)}
                      saved={savedIds.has(s.id)}
                      selected={selectedId === s.id}
                      highlighted={hoveredId === s.id}
                      onSelect={selectFromList}
                      onToggleSave={toggleSave}
                      onHover={setHoveredId}
                      priority={i < 2}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {!showSkeleton && visible.length > 0 && filtersActive && (
            <p className="mt-8 text-center text-caption text-ink-3">
              찾는 매장이 없나요?{' '}
              <button type="button" onClick={resetAll} className="font-semibold text-ink underline underline-offset-4">
                필터 모두 해제
              </button>
            </p>
          )}
        </section>

        {/* ───── 지도 (데스크톱 55%, 모바일 지도 모드) ───── */}
        <section
          aria-label="지도"
          className={`${mobileView === 'map' ? 'block' : 'hidden'} absolute inset-0 lg:relative lg:inset-auto lg:block lg:w-[55%] lg:py-4 lg:pr-4`}
        >
          <MapPanel
            className="h-full w-full lg:rounded-card lg:border lg:border-line"
            stores={visible}
            selectedId={selectedId}
            hoveredId={hoveredId}
            savedIds={savedIds}
            origin={place}
            originLabel={place.label}
            distanceOf={distanceOf}
            onSelect={selectFromMap}
            onHover={setHoveredId}
            onToggleSave={toggleSave}
            onResearch={runSearch}
            fitKey={fitKey}
            showPopup={isDesktop}
            bottomInset={isDesktop ? 0 : sheetPeek}
          />
          {showSkeleton && (
            <div className="absolute inset-0 z-50 grid place-items-center bg-cream/60 backdrop-blur-[1px] lg:inset-y-4 lg:right-4 lg:left-0 lg:rounded-card">
              <span className="rounded-chip bg-surface px-4 py-2 text-caption font-semibold text-ink-2 shadow-float">
                매장을 불러오는 중…
              </span>
            </div>
          )}

          {/* 모바일 바텀시트 */}
          <div className="lg:hidden">
            <MobileSheet
              snap={sheetSnap}
              onSnap={setSheetSnap}
              peek={sheetPeek}
              stores={visible}
              selectedStore={selectedStore}
              loading={showSkeleton}
              savedIds={savedIds}
              distanceOf={distanceOf}
              onSelect={setSelectedId}
              onToggleSave={toggleSave}
              onShowList={() => setMobileView('list')}
              onOpenDetail={(id) => {
                setMobileView('list');
                requestAnimationFrame(() => document.getElementById(`store-${id}`)?.scrollIntoView({ block: 'center' }));
              }}
              empty={empty}
            />
          </div>
        </section>

        {/* 모바일 목록 → 지도 전환 */}
        {mobileView === 'list' && (
          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center pb-[env(safe-area-inset-bottom)] lg:hidden">
            <ToggleButton onClick={() => setMobileView('map')} icon={<MapIcon size={18} />} label="지도 보기" />
          </div>
        )}
      </main>

      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-chip bg-ink px-4 py-2.5 text-caption font-semibold text-white shadow-float"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function ToggleButton({ onClick, icon, label }: { onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pointer-events-auto flex h-12 items-center gap-2 rounded-chip bg-ink px-5 text-label font-bold text-white shadow-float transition-transform duration-150 active:scale-95"
    >
      {icon}
      {label}
    </button>
  );
}

function MobileSheet({
  snap,
  onSnap,
  peek,
  stores,
  selectedStore,
  loading,
  savedIds,
  distanceOf,
  onSelect,
  onToggleSave,
  onShowList,
  onOpenDetail,
  empty,
}: {
  snap: SheetSnap;
  onSnap: (s: SheetSnap) => void;
  peek: number;
  onOpenDetail: (id: string) => void;
  stores: DessertStore[];
  selectedStore: DessertStore | undefined;
  loading: boolean;
  savedIds: ReadonlySet<string>;
  distanceOf: (s: DessertStore) => number;
  onSelect: (id: string | null) => void;
  onToggleSave: (id: string) => void;
  onShowList: () => void;
  empty: React.ReactNode;
}) {
  const directions = selectedStore
    ? `https://map.kakao.com/link/to/${encodeURIComponent(selectedStore.name)},${selectedStore.lat},${selectedStore.lng}`
    : '#';

  return (
    <BottomSheet
      snap={snap}
      onSnap={onSnap}
      peekHeight={peek}
      floating={<ToggleButton onClick={onShowList} icon={<ListIcon size={18} />} label="목록 보기" />}
      header={
        <p className="pt-1 pb-3 text-center text-label text-ink-2" role="status">
          {loading ? (
            '매장을 찾고 있어요…'
          ) : (
            <>
              이 지역 디저트 매장 <span className="font-bold text-ink tabular-nums">{stores.length}</span>곳
            </>
          )}
        </p>
      }
    >
      {snap === 'peek' && selectedStore ? (
        <div className="px-2">
          <StoreRow
            store={selectedStore}
            distance={distanceOf(selectedStore)}
            saved={savedIds.has(selectedStore.id)}
            onToggleSave={onToggleSave}
          />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenDetail(selectedStore.id)}
              className="grid h-11 place-items-center rounded-control bg-ink text-label font-bold text-white"
            >
              상세 보기
            </button>
            <a
              href={directions}
              target="_blank"
              rel="noreferrer"
              className="grid h-11 place-items-center rounded-control border border-line-strong text-label font-bold text-ink"
            >
              길찾기
            </a>
          </div>
        </div>
      ) : stores.length === 0 && !loading ? (
        empty
      ) : (
        <ul className="divide-y divide-line">
          {stores.map((s) => (
            <li key={s.id} className="py-1">
              <StoreRow
                store={s}
                distance={distanceOf(s)}
                saved={savedIds.has(s.id)}
                onToggleSave={onToggleSave}
                onSelect={(id) => {
                  onSelect(id);
                  onSnap('peek');
                }}
                selected={selectedStore?.id === s.id}
              />
            </li>
          ))}
        </ul>
      )}
    </BottomSheet>
  );
}

/** 화면 폭 조건을 구독한다. 서버 렌더와 첫 렌더에서는 false */
function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return matches;
}
