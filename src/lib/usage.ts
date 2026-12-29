import type { StoreAction } from './purchaseGuide';

export const VISITOR_KEY = 'dessertpin.visitor';
const EVENTS_PATH = '/api/public/events';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type UsageEvent = {
  type:
    | 'MENU_VIEW'
    | 'AREA_MENU_VIEW'
    | 'DIRECTIONS_CLICK'
    | 'ORDER_CLICK'
    | 'INSTAGRAM_CLICK'
    | 'FAVORITE_ADD'
    | 'FAVORITE_REMOVE';
  // 관심 저장·해제 기록에는 넣지 않는다. 무엇을 저장했는지는 서버에 보내지 않는다.
  menuSlug?: string;
  areaSlug?: string;
  storeId?: string;
};

const ACTION_TYPES: Record<StoreAction['kind'], UsageEvent['type']> = {
  order: 'ORDER_CLICK',
  instagram: 'INSTAGRAM_CLICK',
  directions: 'DIRECTIONS_CLICK',
};

// 저장소를 쓸 수 없는 브라우저에서 페이지가 떠 있는 동안 쓰는 번호.
let memoryId: string | null = null;

export function getVisitorId(storage: Pick<Storage, 'getItem' | 'setItem'> | null, makeId: () => string): string {
  try {
    if (storage) {
      const saved = storage.getItem(VISITOR_KEY);
      if (saved && UUID.test(saved)) {
        return saved;
      }
      const made = makeId();
      storage.setItem(VISITOR_KEY, made);
      return made;
    }
  } catch {
    // 아래의 메모리 번호를 쓴다.
  }
  memoryId ??= makeId();
  return memoryId;
}

export function shouldSend(nav: { webdriver?: boolean }): boolean {
  return !nav.webdriver;
}

// 사생활 보호 설정에서는 localStorage를 읽는 것만으로 예외가 난다.
function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// randomUUID는 보안 컨텍스트에만 있다. 난수 생성 수단이 아예 없으면 예외가 나서 보내지 않는다.
function randomId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// 이 브라우저의 방문자 번호. 조회 기록과 제보가 같은 번호를 쓴다.
export function currentVisitorId(): string {
  return getVisitorId(browserStorage(), randomId);
}

function tryBeacon(body: string): boolean {
  try {
    return Boolean(navigator.sendBeacon?.(EVENTS_PATH, new Blob([body], { type: 'application/json' })));
  } catch {
    return false;
  }
}

// 기록은 실패해도 되지만 화면 표시와 링크 이동은 막으면 안 된다. 기다리지 않고 예외는 삼킨다.
export function sendUsage(event: UsageEvent): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (!shouldSend(navigator)) {
      return;
    }
    const visitorId = currentVisitorId();
    const body = JSON.stringify({ visitorId, ...event });
    if (tryBeacon(body)) {
      return;
    }
    fetch(EVENTS_PATH, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body,
    }).catch(() => {});
  } catch {
    // 기록 실패는 무시한다.
  }
}

export function actionEventType(kind: StoreAction['kind']): UsageEvent['type'] {
  return ACTION_TYPES[kind];
}
