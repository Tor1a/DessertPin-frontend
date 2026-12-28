import type { StoreAction } from './purchaseGuide';

export const VISITOR_KEY = 'dessertpin.visitor';
const EVENTS_PATH = '/api/public/events';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type UsageEvent = {
  type: 'MENU_VIEW' | 'AREA_MENU_VIEW' | 'DIRECTIONS_CLICK' | 'ORDER_CLICK' | 'INSTAGRAM_CLICK';
  menuSlug: string;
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

// 기록은 실패해도 되지만 화면 표시와 링크 이동은 막으면 안 된다. 기다리지 않고 예외는 삼킨다.
export function sendUsage(event: UsageEvent): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (!shouldSend(navigator)) {
      return;
    }
    const visitorId = getVisitorId(browserStorage(), () => crypto.randomUUID());
    const body = JSON.stringify({ visitorId, ...event });
    if (navigator.sendBeacon?.(EVENTS_PATH, new Blob([body], { type: 'application/json' }))) {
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
