'use client';

import Image from 'next/image';
import type { DessertStore } from '../_data/stores';
import { formatCount, formatDistance, formatPrice, formatReportedAgo, photoBadges } from '../_lib/explore';
import { OpenStatus, PhotoBadge } from './Badges';
import { HeartIcon, StarIcon } from './icons';

type Props = {
  store: DessertStore;
  distance: number;
  saved: boolean;
  selected: boolean;
  highlighted: boolean;
  onSelect: (id: string) => void;
  onToggleSave: (id: string) => void;
  onHover?: (id: string | null) => void;
  /** 첫 화면에 보이는 카드만 우선 로드 */
  priority?: boolean;
  sizes?: string;
};

export function StoreCard({
  store,
  distance,
  saved,
  selected,
  highlighted,
  onSelect,
  onToggleSave,
  onHover,
  priority,
  sizes = '(min-width: 1280px) 22vw, (min-width: 1024px) 40vw, 100vw',
}: Props) {
  const soldOut = store.stock === 'SOLD_OUT';
  const badges = photoBadges(store);

  return (
    <article
      onMouseEnter={() => onHover?.(store.id)}
      onMouseLeave={() => onHover?.(null)}
      data-selected={selected || undefined}
      className={`group relative flex flex-col overflow-hidden rounded-card border bg-surface transition-[box-shadow,border-color,transform] duration-200 ease-out-soft ${
        selected
          ? 'border-coral shadow-card-hover ring-2 ring-coral/30'
          : highlighted
            ? 'border-line-strong shadow-card-hover'
            : 'border-line shadow-card hover:border-line-strong hover:shadow-card-hover'
      }`}
    >
      {/* 사진 */}
      <div className="relative aspect-[4/3] overflow-hidden bg-sunken">
        <Image
          src={store.image}
          alt={store.imageAlt}
          fill
          sizes={sizes}
          priority={priority}
          className={`object-cover transition-transform duration-500 ease-out-soft motion-safe:group-hover:scale-[1.03] ${
            soldOut ? 'grayscale-[85%] opacity-80' : ''
          }`}
        />

        {/* 사진 위 글자가 어떤 사진에서도 읽히도록 위쪽만 살짝 어둡게 */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/25 to-transparent" />

        {badges.length > 0 && (
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {badges.map((b) => (
              <PhotoBadge key={b.kind} badge={b} />
            ))}
          </div>
        )}

        {soldOut && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-ink/45 text-white">
            <span className="rounded-chip bg-status-soldout px-3.5 py-1.5 text-label font-bold tracking-tight shadow-badge">
              오늘 품절
            </span>
            <span className="text-micro font-medium text-white/90 tabular-nums">
              {formatReportedAgo(store.reportedMinutesAgo)} 제보
            </span>
          </div>
        )}
      </div>

      {/* 본문 */}
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-heading font-bold text-ink">
            <button
              type="button"
              onClick={() => onSelect(store.id)}
              aria-pressed={selected}
              className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none after:rounded-card focus-visible:after:outline-2 focus-visible:after:outline-ink focus-visible:after:outline-offset-2"
            >
              {store.name}
            </button>
          </h3>
          <span className="mt-0.5 inline-flex shrink-0 items-center gap-0.5 text-caption tabular-nums">
            <StarIcon size={14} className="text-coral" />
            <span className="font-semibold text-ink">{store.rating.toFixed(1)}</span>
            <span className="text-ink-3">({formatCount(store.reviewCount)})</span>
          </span>
        </div>

        <p className="flex items-baseline justify-between gap-3 text-body">
          <span className={`truncate ${soldOut ? 'text-ink-3 line-through decoration-ink-3/60' : 'text-ink-2'}`}>
            {store.menu.name}
          </span>
          <span className={`shrink-0 font-bold tabular-nums ${soldOut ? 'text-ink-3' : 'text-ink'}`}>
            {formatPrice(store.menu.price)}
          </span>
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
          <OpenStatus store={store} />
          <span className="text-line-strong" aria-hidden="true">
            ·
          </span>
          <span className="text-caption text-ink-2 tabular-nums">
            {store.area} {formatDistance(distance)}
          </span>
        </div>
      </div>

      {/* 저장: 카드 전체 버튼 위에 올라와야 하므로 z-10 */}
      <button
        type="button"
        onClick={() => onToggleSave(store.id)}
        aria-pressed={saved}
        aria-label={saved ? `${store.name} 저장 취소` : `${store.name} 저장`}
        className="absolute top-2 right-2 z-10 grid size-11 place-items-center rounded-full transition-transform duration-150 active:scale-90"
      >
        <span
          className={`grid size-9 place-items-center rounded-full shadow-badge backdrop-blur-sm transition-colors ${
            saved ? 'bg-white text-coral' : 'bg-black/30 text-white hover:bg-black/45'
          }`}
        >
          <HeartIcon size={18} filled={saved} />
        </span>
      </button>
    </article>
  );
}

export function StoreCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card" aria-hidden="true">
      <div className="aspect-[4/3] bg-sunken motion-safe:animate-pulse" />
      <div className="space-y-2.5 p-4">
        <div className="flex justify-between gap-6">
          <div className="h-5 w-2/5 rounded-md bg-sunken motion-safe:animate-pulse" />
          <div className="h-4 w-16 rounded-md bg-sunken motion-safe:animate-pulse" />
        </div>
        <div className="flex justify-between gap-6">
          <div className="h-4 w-3/5 rounded-md bg-sunken motion-safe:animate-pulse" />
          <div className="h-4 w-14 rounded-md bg-sunken motion-safe:animate-pulse" />
        </div>
        <div className="h-4 w-1/2 rounded-md bg-sunken motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
