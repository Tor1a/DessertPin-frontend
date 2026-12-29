import { PURCHASE_MODE_LABELS, daysAgo, directionsUrl, instagramUrl, monthDay } from './publicFormat';
import type { PublicOffering, PublicStore, PurchaseMode } from './types';

export type PurchaseKind = 'WALK_IN' | 'RESERVATION' | 'DELIVERY';
export type StoreAction = { kind: 'order' | 'instagram' | 'directions'; label: string; href: string };

export const STALE_DAYS = 30;
export const RECENT_DAYS = 30;

const MODE_ORDER: PurchaseMode[] = ['WALK_IN', 'RESERVATION', 'DELIVERY_ONLY'];

export function purchaseKind(offerings: Pick<PublicOffering, 'purchaseMode'>[]): PurchaseKind {
  const modes = offerings.map((o) => o.purchaseMode).filter((m) => m !== 'UNKNOWN');
  if (modes.length === 0 || modes.includes('WALK_IN')) {
    return 'WALK_IN';
  }
  return modes.includes('RESERVATION') ? 'RESERVATION' : 'DELIVERY';
}

// javascript: 같은 주소가 링크가 되지 않게 http(s)만 통과시킨다.
export function safeOrderUrl(url: string | null): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

export function storeModeLabels(offerings: Pick<PublicOffering, 'purchaseMode'>[]): string[] {
  return MODE_ORDER.filter((mode) => offerings.some((o) => o.purchaseMode === mode)).flatMap(
    (mode) => PURCHASE_MODE_LABELS[mode] ?? [],
  );
}

export type OfferingRow = { offering: PublicOffering; modeLabel: string | null };

// 구매 방식은 카드 위쪽 배지가 이미 보여 준다. 줄에는 거기에 없는 정보만 남긴다.
// 방식이 섞인 매장은 어느 상품·안내가 어느 방식인지가 추가 정보라서 함께 적는다.
export function offeringRows(offerings: PublicOffering[]): OfferingRow[] {
  const mixed = new Set(offerings.map((o) => o.purchaseMode)).size > 1;
  return offerings.flatMap((offering) => {
    const described = Boolean(offering.displayName || offering.price !== null || offering.saleNote);
    if (!described && !offering.sourceUrl) {
      return [];
    }
    return [{ offering, modeLabel: mixed && described ? PURCHASE_MODE_LABELS[offering.purchaseMode] : null }];
  });
}

// actions[0]이 대표 버튼이다.
export function purchaseActions(
  store: Pick<PublicStore, 'name' | 'lat' | 'lng' | 'instagramHandle' | 'orderUrl' | 'offerings'>,
): { actions: StoreAction[]; note: string | null } {
  const kind = purchaseKind(store.offerings);
  const url = safeOrderUrl(store.orderUrl);
  const directions: StoreAction = {
    kind: 'directions',
    label: '카카오맵 길찾기',
    href: directionsUrl(store.name, store.lat, store.lng),
  };
  const order = (label: string): StoreAction | null => (url ? { kind: 'order', label, href: url } : null);
  const instagram = (label = '인스타그램'): StoreAction | null =>
    store.instagramHandle ? { kind: 'instagram', label, href: instagramUrl(store.instagramHandle) } : null;
  const result = (actions: (StoreAction | null)[], note: string | null = null) => ({
    actions: actions.filter((a) => a !== null),
    note,
  });

  if (kind === 'RESERVATION') {
    if (url) {
      return result([order('예약하기'), directions, instagram()]);
    }
    if (store.instagramHandle) {
      return result([instagram('인스타그램에서 예약 방법 보기'), directions]);
    }
    return result([directions], '예약 방법은 매장에 문의해 주세요');
  }
  if (kind === 'DELIVERY') {
    return url
      ? result([order('주문하기'), directions, instagram()])
      : result([directions, instagram()], `배달앱에서 '${store.name}' 매장을 검색해 주세요`);
  }
  return result([directions, order('예약·주문 링크'), instagram()]);
}

export function isStale(lastVerifiedAt: string, now: string): boolean {
  return daysAgo(lastVerifiedAt, now) >= STALE_DAYS;
}

export function recentFirstSeenLabel(day: string | null, now: string): string | null {
  if (!day) {
    return null;
  }
  const days = daysAgo(day, now);
  return days >= 0 && days < RECENT_DAYS ? `${monthDay(day)} 신규` : null;
}
