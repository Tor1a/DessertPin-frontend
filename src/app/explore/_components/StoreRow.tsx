'use client';

import Image from 'next/image';
import type { DessertStore } from '../_data/stores';
import { formatCount, formatDistance, formatPrice, photoBadges } from '../_lib/explore';
import { OpenStatus } from './Badges';
import { HeartIcon, StarIcon } from './icons';

const BADGE_TEXT: Record<string, string> = {
  low: 'text-status-low',
  waiting: 'text-status-waiting',
  new: 'text-pistachio-ink',
};

/** 가로형 매장 요약. 지도 팝업과 모바일 바텀시트에서 쓴다. */
export function StoreRow({
  store,
  distance,
  saved,
  onToggleSave,
  onSelect,
  selected,
}: {
  store: DessertStore;
  distance: number;
  saved: boolean;
  onToggleSave: (id: string) => void;
  onSelect?: (id: string) => void;
  selected?: boolean;
}) {
  const soldOut = store.stock === 'SOLD_OUT';
  const badges = photoBadges(store);

  const body = (
    <>
      <div className="relative size-[88px] shrink-0 overflow-hidden rounded-xl bg-sunken">
        <Image
          src={store.image}
          alt=""
          fill
          sizes="88px"
          className={`object-cover ${soldOut ? 'grayscale-[85%] opacity-80' : ''}`}
        />
        {soldOut && (
          <span className="absolute inset-x-0 bottom-0 bg-status-soldout/90 py-0.5 text-center text-micro font-bold text-white">
            품절
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 pr-9">
        <p className="truncate text-heading font-bold text-ink">{store.name}</p>
        <p className="mt-0.5 flex items-baseline gap-2 text-caption">
          <span className={`truncate ${soldOut ? 'text-ink-3 line-through' : 'text-ink-2'}`}>{store.menu.name}</span>
          <span className={`shrink-0 font-bold tabular-nums ${soldOut ? 'text-ink-3' : 'text-ink'}`}>
            {formatPrice(store.menu.price)}
          </span>
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <OpenStatus store={store} />
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-caption text-ink-2 tabular-nums">
          <span className="inline-flex items-center gap-0.5">
            <StarIcon size={13} className="text-coral" />
            <span className="font-semibold text-ink">{store.rating.toFixed(1)}</span>
            <span className="text-ink-3">({formatCount(store.reviewCount)})</span>
          </span>
          <span className="text-line-strong" aria-hidden="true">
            ·
          </span>
          <span>{formatDistance(distance)}</span>
          {badges.map((b) => (
            <span key={b.kind} className={`font-semibold ${BADGE_TEXT[b.kind]}`}>
              {b.label}
            </span>
          ))}
        </p>
      </div>
    </>
  );

  return (
    <div className="relative">
      {onSelect ? (
        <button
          type="button"
          onClick={() => onSelect(store.id)}
          aria-pressed={selected}
          className={`flex w-full items-center gap-3.5 rounded-card p-2 text-left transition-colors ${
            selected ? 'bg-coral-soft' : 'hover:bg-sunken'
          }`}
        >
          {body}
        </button>
      ) : (
        <div className="flex items-center gap-3.5">{body}</div>
      )}
      <button
        type="button"
        onClick={() => onToggleSave(store.id)}
        aria-pressed={saved}
        aria-label={saved ? `${store.name} 저장 취소` : `${store.name} 저장`}
        className={`absolute top-0 right-0 grid size-11 place-items-center rounded-full transition-colors ${
          saved ? 'text-coral' : 'text-ink-3 hover:text-ink'
        }`}
      >
        <HeartIcon size={20} filled={saved} />
      </button>
    </div>
  );
}
