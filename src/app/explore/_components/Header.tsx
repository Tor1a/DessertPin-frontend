'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Place } from '../_data/stores';
import { BookmarkIcon, CheckIcon, ChevronDownIcon, CloseIcon, CrosshairIcon, PinIcon, SearchIcon } from './icons';

type Props = {
  query: string;
  onQueryChange: (q: string) => void;
  places: Place[];
  placeLabel: string;
  placeId: string;
  onPickPlace: (place: Place) => void;
  onUseCurrentLocation: () => void;
  locating: boolean;
  savedCount: number;
  savedOnly: boolean;
  onToggleSavedOnly: () => void;
};

export function Header(props: Props) {
  const { query, onQueryChange, savedCount, savedOnly, onToggleSavedOnly } = props;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center gap-x-3 gap-y-2.5 px-4 pt-3 pb-3 lg:flex-nowrap lg:gap-5 lg:px-6">
        {/* 로고 */}
        <Link href="/explore" className="flex shrink-0 items-center gap-2 rounded-control" aria-label="디저트핀 홈">
          <span className="grid size-8 place-items-center rounded-[10px] bg-coral text-white">
            <PinIcon size={18} strokeWidth={2.2} />
          </span>
          <span className="text-title font-extrabold tracking-[-0.04em] text-ink">
            디저트핀
          </span>
        </Link>

        {/* 모바일: 로고 줄 오른쪽 / 데스크톱: 검색창 오른쪽 */}
        <div className="ml-auto flex items-center gap-1 lg:order-3 lg:ml-0">
          <LocationPicker {...props} />
          <button
            type="button"
            onClick={onToggleSavedOnly}
            aria-pressed={savedOnly}
            aria-label={`저장한 매장${savedOnly ? ' 보기 끄기' : '만 보기'} (${savedCount}곳)`}
            className={`relative grid size-11 place-items-center rounded-control transition-colors ${
              savedOnly ? 'bg-ink text-white' : 'text-ink hover:bg-sunken'
            }`}
          >
            <BookmarkIcon size={20} filled={savedOnly} />
            {savedCount > 0 && (
              <span className="absolute top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-chip bg-coral px-1 text-[11px] leading-none font-bold text-white tabular-nums ring-2 ring-cream">
                {savedCount}
              </span>
            )}
          </button>
        </div>

        {/* 통합 검색 */}
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="relative order-last w-full lg:order-2 lg:mx-auto lg:max-w-xl"
        >
          <label htmlFor="dp-search" className="sr-only">
            지역명이나 디저트 메뉴로 검색
          </label>
          <SearchIcon size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3" />
          <input
            id="dp-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="성수동, 두바이 초콜릿, 소금빵…"
            className="h-12 w-full rounded-chip border border-line bg-surface pr-12 pl-11 text-body text-ink shadow-card placeholder:text-ink-3 transition-[border-color,box-shadow] focus:border-ink focus:outline-none focus-visible:outline-none focus:ring-4 focus:ring-ink/8 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="검색어 지우기"
              className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-full text-ink-3 hover:text-ink"
            >
              <span className="grid size-6 place-items-center rounded-full bg-sunken">
                <CloseIcon size={14} strokeWidth={2.4} />
              </span>
            </button>
          )}
        </form>
      </div>
    </header>
  );
}

function LocationPicker({ places, placeId, placeLabel, onPickPlace, onUseCurrentLocation, locating }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        className="flex h-11 items-center gap-1.5 rounded-control px-2.5 text-label font-semibold text-ink transition-colors hover:bg-sunken"
      >
        <CrosshairIcon size={18} className="text-coral-ink" />
        <span className="max-w-[9rem] truncate">{locating ? '위치 찾는 중…' : placeLabel}</span>
        <ChevronDownIcon size={16} className={`text-ink-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-full right-0 z-50 mt-2 w-64 overflow-hidden rounded-card border border-line bg-surface p-1.5 shadow-float">
          <p className="px-3 pt-2 pb-1.5 text-micro font-semibold text-ink-3">거리 기준 위치</p>
          <button
            type="button"
            onClick={() => {
              onUseCurrentLocation();
              setOpen(false);
            }}
            className="flex min-h-11 w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-label font-semibold text-coral-ink hover:bg-coral-soft"
          >
            <CrosshairIcon size={18} />
            현재 위치 사용
          </button>
          <div className="my-1 h-px bg-line" />
          <ul>
            {places.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    onPickPlace(p);
                    setOpen(false);
                  }}
                  className="flex min-h-11 w-full items-center justify-between rounded-[10px] px-3 text-left text-label text-ink hover:bg-sunken"
                >
                  {p.label}
                  {p.id === placeId && <CheckIcon size={16} className="text-coral-ink" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
