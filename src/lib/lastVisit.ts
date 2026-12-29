import { createBrowserStore } from './browserStore';

export const LAST_VISIT_KEY = 'dessertpin.lastVisit';
const NEW_VISIT_AFTER_MS = 30 * 60 * 1000;

export type LastVisit = { seenAt: string; baseline: string | null };

const isTime = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value));

export function parseLastVisit(raw: string | null): LastVisit | null {
  try {
    const saved = JSON.parse(raw ?? 'null') as Partial<LastVisit> | null;
    if (!isTime(saved?.seenAt)) {
      return null;
    }
    return { seenAt: saved.seenAt, baseline: isTime(saved.baseline) ? saved.baseline : null };
  } catch {
    return null;
  }
}

// 30분 넘게 비운 뒤에 다시 와야 새 방문이다. 새로고침으로는 "지난 방문"이 바뀌지 않는다.
export function nextLastVisit(prev: LastVisit | null, now: Date): LastVisit {
  const seenAt = now.toISOString();
  if (!prev) {
    return { seenAt, baseline: null };
  }
  const away = now.getTime() - Date.parse(prev.seenAt);
  return { seenAt, baseline: away >= NEW_VISIT_AFTER_MS ? prev.seenAt : prev.baseline };
}

export const lastVisitStore = createBrowserStore(LAST_VISIT_KEY);

export const readBaseline = () => parseLastVisit(lastVisitStore.read())?.baseline ?? null;

export function touchLastVisit(now = new Date()) {
  lastVisitStore.write(JSON.stringify(nextLastVisit(parseLastVisit(lastVisitStore.read()), now)));
}
