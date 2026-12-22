import type { DessertStore } from '../_data/stores';
import { formatPrice, type PhotoBadge as PhotoBadgeData } from '../_lib/explore';

const PHOTO_BADGE_STYLE: Record<PhotoBadgeData['kind'], string> = {
  soldout: 'bg-status-soldout text-white',
  low: 'bg-status-low text-white',
  waiting: 'bg-status-waiting text-white',
  new: 'bg-status-new text-ink',
};

/** 사진 위에 올리는 뱃지. 불투명 면 + 그림자로 어떤 사진 위에서도 읽힌다. */
export function PhotoBadge({ badge }: { badge: PhotoBadgeData }) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1 rounded-chip px-2.5 text-micro font-semibold whitespace-nowrap shadow-badge ${PHOTO_BADGE_STYLE[badge.kind]}`}
    >
      {badge.kind === 'low' && <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />}
      {badge.label}
    </span>
  );
}

/** 대표 메뉴 가격. 품절이면 흐리게 하고 취소선을 그어 '지금은 살 수 없음'을 뜻한다 (지도 핀과 같은 규칙) */
export function PriceText({ price, soldOut, className = '' }: { price: number; soldOut: boolean; className?: string }) {
  return (
    <span className={`shrink-0 font-bold tabular-nums ${soldOut ? 'text-ink-3 line-through decoration-2 decoration-ink-3/70' : 'text-ink'} ${className}`}>
      {soldOut && <span className="sr-only">품절, </span>}
      {formatPrice(price)}
    </span>
  );
}

const OPEN_LABEL: Record<DessertStore['open'], string> = {
  OPEN: '영업중',
  BREAK: '브레이크 타임',
  CLOSED: '영업 종료',
};

/** 본문 안의 영업 상태. 색과 함께 글자로도 상태를 말한다. */
export function OpenStatus({ store }: { store: DessertStore }) {
  const isOpen = store.open === 'OPEN';
  return (
    <span className="inline-flex items-center gap-1.5 text-caption whitespace-nowrap">
      <span
        className={`size-2 rounded-full ${isOpen ? 'bg-pistachio' : 'bg-line-strong'}`}
        aria-hidden="true"
      />
      <span className={`font-semibold ${isOpen ? 'text-pistachio-ink' : 'text-ink-3'}`}>{OPEN_LABEL[store.open]}</span>
      <span className="text-ink-3 tabular-nums">{store.hoursNote}</span>
    </span>
  );
}
