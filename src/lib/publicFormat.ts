import type { AreaMenuData, MenuStatus, PurchaseMode } from './types';

export const STATUS_LABELS: Record<Exclude<MenuStatus, 'CANDIDATE'>, string> = {
  TRENDING: '유행 중',
  STEADY: '꾸준히 판매 중',
  FADING: '줄어드는 중',
  ARCHIVED: '현재 확인된 판매처 없음',
};

export const PURCHASE_MODE_LABELS: Record<PurchaseMode, string | null> = {
  WALK_IN: '방문 구매',
  RESERVATION: '예약 필수',
  DELIVERY_ONLY: '배달 전용',
  UNKNOWN: null,
};

const DAY_MS = 24 * 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000; // 한국은 서머타임이 없다.

// 시각(ISO)이든 날짜(YYYY-MM-DD)든 한국 날짜 YYYY-MM-DD로 바꾼다.
export function kstDay(iso: string): string {
  return new Date(Date.parse(iso) + KST_OFFSET_MS).toISOString().slice(0, 10);
}

// now는 호출하는 쪽이 넘긴다. 서버 HTML과 하이드레이션이 같은 값을 내야 한다.
export function daysAgo(iso: string, now: string): number {
  return (Date.parse(kstDay(now)) - Date.parse(kstDay(iso))) / DAY_MS;
}

function ago(iso: string, now: string): string {
  const days = daysAgo(iso, now);
  return days <= 0 ? '오늘' : `${days}일 전`;
}

export function verifiedLabel(lastVerifiedAt: string, now: string): string {
  return `${ago(lastVerifiedAt, now)} 확인`;
}

export function firstSeenLabel(firstSeenOn: string, now: string): string {
  return `${ago(firstSeenOn, now)} 최초 확인`;
}

export function monthDay(isoOrDay: string): string {
  const [, month, day] = kstDay(isoOrDay).split('-');
  return `${Number(month)}월 ${Number(day)}일`;
}

// 시각(ISO)을 한국 시간 YYYY-MM-DD HH:mm:ss로 바꾼다.
export function kstDateTime(iso: string): string {
  return new Date(Date.parse(iso) + KST_OFFSET_MS).toISOString().slice(0, 19).replace('T', ' ');
}

export function priceLabel(price: number): string {
  return `${price.toLocaleString('ko-KR')}원`;
}

export function directionsUrl(name: string, lat: number, lng: number): string {
  return `https://map.kakao.com/link/to/${encodeURIComponent(name)},${lat},${lng}`;
}

export function instagramUrl(handle: string): string {
  return `https://www.instagram.com/${encodeURIComponent(handle)}/`;
}

export function distanceLabel(meters: number): string {
  const rounded = Math.round(meters);
  return rounded < 1000 ? `${rounded}m` : `${(meters / 1000).toFixed(1)}km`;
}

// 보관 메뉴는 상태 라벨에 같은 문구가 있어 null이다.
export function emptyStoresText(status: MenuStatus, areaName?: string): string | null {
  if (status === 'ARCHIVED') {
    return null;
  }
  return areaName ? `아직 ${areaName}에서 판매처를 확인하지 못했어요` : '아직 판매처를 확인하지 못했어요';
}

// 보관 메뉴에는 가까운 곳을 안내하지 않는다.
export function nearestStoreText(status: MenuStatus, nearest: AreaMenuData['nearest']): string | null {
  if (status === 'ARCHIVED' || !nearest) {
    return null;
  }
  const area = nearest.areaName ? ` (${nearest.areaName})` : '';
  return `현재 등록된 판매처 중 가장 가까운 곳: ${nearest.storeName}${area}`;
}

// 매장이 3곳 미만인 상권 × 메뉴 페이지는 색인하지 않는다.
export function areaMenuRobots(storeCount: number): { index: boolean; follow: boolean } | undefined {
  return storeCount < 3 ? { index: false, follow: true } : undefined;
}
