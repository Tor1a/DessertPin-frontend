import { createBrowserStore } from './browserStore';
import { MY_AREA_KEY } from './myArea';

export type Fav = { slug: string; name: string };

export const FAV_MENUS_KEY = 'dessertpin.favMenus';
export const FAV_AREAS_KEY = 'dessertpin.favAreas';
export const MAX_FAV_MENUS = 20;
export const MAX_FAV_AREAS = 5;

function parseJson(raw: string | null): unknown {
  try {
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function toFav(value: unknown): Fav | null {
  const v = value as Partial<Fav> | null;
  return typeof v?.slug === 'string' && v.slug !== '' && typeof v.name === 'string' ? { slug: v.slug, name: v.name } : null;
}

export function parseFavs(raw: string | null, max: number): Fav[] {
  const saved = parseJson(raw);
  if (!Array.isArray(saved)) {
    return [];
  }
  const bySlug = new Map<string, Fav>();
  for (const item of saved) {
    const fav = toFav(item);
    if (fav && !bySlug.has(fav.slug)) bySlug.set(fav.slug, fav);
  }
  return [...bySlug.values()].slice(0, max);
}

export function toggleFav(list: Fav[], item: Fav, max: number): { list: Fav[]; full: boolean } {
  if (list.some((f) => f.slug === item.slug)) {
    return { list: list.filter((f) => f.slug !== item.slug), full: false };
  }
  if (list.length >= max) {
    return { list, full: true };
  }
  return { list: [...list, { slug: item.slug, name: item.name }], full: false };
}

// 예전 "내 동네" 하나를 관심 상권 목록으로. 옮길 게 없으면 null
export function migrateMyArea(myAreaRaw: string | null, favAreasRaw: string | null): Fav[] | null {
  if (favAreasRaw !== null) {
    return null;
  }
  const old = toFav(parseJson(myAreaRaw));
  return old ? [old] : null;
}

// valid에 있는 것만 현재 이름으로 남긴다. valid는 서버에서 실제로 받은 목록이라, 비었으면 모두 지운다.
export function pruneFavs(list: Fav[], valid: Fav[]): Fav[] {
  return list.flatMap((f) => {
    const now = valid.find((v) => v.slug === f.slug);
    return now ? [{ slug: now.slug, name: now.name }] : [];
  });
}

function migrate() {
  try {
    // 이미 옮긴 뒤에 배포 전 화면을 띄워 둔 탭이 다시 쓴 옛 값은 지운다
    if (localStorage.getItem(FAV_AREAS_KEY) !== null) {
      localStorage.removeItem(MY_AREA_KEY);
      return;
    }
    const list = migrateMyArea(localStorage.getItem(MY_AREA_KEY), areasStore.read());
    // 새 키에 남기지 못했으면 옛 값을 지우지 않는다
    if (list && areasStore.write(JSON.stringify(list))) localStorage.removeItem(MY_AREA_KEY);
  } catch {
    // 저장소를 쓸 수 없으면 옮길 것도 없다
  }
}

export const menusStore = createBrowserStore(FAV_MENUS_KEY);
export const areasStore = createBrowserStore(FAV_AREAS_KEY, migrate);

const menus = () => parseFavs(menusStore.read(), MAX_FAV_MENUS);
const areas = () => parseFavs(areasStore.read(), MAX_FAV_AREAS);

// 렌더를 기다리지 않고 지금 저장된 목록을 읽는다
export const readFavorites = () => ({ menus: menus(), areas: areas() });

// 빈 목록도 "[]"로 남겨 옛 내 동네를 다시 옮기지 않는다.
function save(store: typeof menusStore, before: Fav[], after: Fav[]) {
  const value = JSON.stringify(after);
  if (value !== JSON.stringify(before)) store.write(value);
}

// false면 가득 차서 저장하지 않은 것
export function toggleMenu(item: Fav): boolean {
  const before = menus();
  const { list, full } = toggleFav(before, item, MAX_FAV_MENUS);
  save(menusStore, before, list);
  return !full;
}

export function addArea(item: Fav): boolean {
  const before = areas();
  if (before.some((a) => a.slug === item.slug)) {
    return true;
  }
  const { list, full } = toggleFav(before, item, MAX_FAV_AREAS);
  save(areasStore, before, list);
  return !full;
}

export function removeArea(slug: string) {
  const before = areas();
  save(areasStore, before, before.filter((a) => a.slug !== slug));
}

export function makeDefault(slug: string) {
  const before = areas();
  save(areasStore, before, [...before.filter((a) => a.slug === slug), ...before.filter((a) => a.slug !== slug)]);
}

export function pruneAreas(valid: Fav[]) {
  const before = areas();
  save(areasStore, before, pruneFavs(before, valid));
}

// 조회에 성공했고 그 응답이 지금 목록으로 요청한 것일 때만 부른다. 응답에 없는 항목은 지워진다.
export function prune(valid: { menus: Fav[]; areas: Fav[] }) {
  const before = menus();
  save(menusStore, before, pruneFavs(before, valid.menus));
  pruneAreas(valid.areas);
}
