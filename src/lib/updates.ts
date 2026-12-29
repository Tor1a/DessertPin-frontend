import type { Fav } from './favorites';
import { monthDay } from './publicFormat';

export type UpdateItem = {
  areaSlug: string;
  areaName: string;
  menuSlug: string;
  menuName: string;
  storeCount: number;
  latestAt: string;
};
export type UpdatesResponse = { areas: Fav[]; menus: Fav[]; since: string | null; items: UpdateItem[]; total: number };

type Favorites = { areas: Fav[]; menus: Fav[] };

// 실패하면 null. 부르는 쪽은 이때 저장 목록을 건드리지 않는다.
export async function fetchUpdates(areas: string[], menus: string[], since: string | null): Promise<UpdatesResponse | null> {
  const list = (slugs: string[]) => slugs.map(encodeURIComponent).join(',');
  let query = `areas=${list(areas)}`;
  if (menus.length > 0) query += `&menus=${list(menus)}`;
  if (since) query += `&since=${encodeURIComponent(since)}`;
  try {
    const res = await fetch(`/api/public/updates?${query}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const body = (await res.json()) as UpdatesResponse;
    // 모양이 다른 응답으로 저장 목록을 지우지 않는다
    return [body.areas, body.menus, body.items].every(Array.isArray) ? body : null;
  } catch {
    return null;
  }
}

const sameSlugs = (requested: string[], now: Fav[]) =>
  requested.length === now.length && now.every((f) => requested.includes(f.slug));

// 순서만 바뀐 목록(기본 상권 변경)은 같은 조회로 본다.
export const slugKey = (list: Fav[]) => list.map((f) => f.slug).sort().join(',');

// 조회하고, 그 사이에 저장 목록이 바뀌지 않았을 때만 정리한다. 바뀌었으면 새로 저장한 항목이 지워질 수 있다.
export async function syncUpdates(
  areas: string[],
  menus: string[],
  since: string | null,
  current: () => Favorites,
  prune: (valid: Favorites) => void,
): Promise<UpdatesResponse | null> {
  const data = await fetchUpdates(areas, menus, since);
  if (data) {
    const now = current();
    if (sameSlugs(areas, now.areas) && sameSlugs(menus, now.menus)) prune(data);
  }
  return data;
}

// 첫 방문(baseline 없음)에는 줄이 없다.
export function updatesHeadline(baseline: string | null, total: number): string | null {
  if (!baseline) return null;
  return total > 0 ? `지난 방문(${monthDay(baseline)}) 이후 새 판매처 ${total}곳` : '지난 방문 이후 새 판매처가 없어요';
}

export function updateLine(item: UpdateItem): string {
  return `${item.areaName} · ${item.menuName} · ${item.storeCount}곳 새로`;
}
