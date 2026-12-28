import type { AdminStore } from './types';

const HANDLE = /^[A-Za-z0-9._]{1,30}$/;
const PROFILE_URL = /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]+)/i;
// 계정이 아니라 게시물·탐색 화면을 가리키는 첫 경로
const RESERVED_SEGMENTS = new Set(['p', 'reel', 'reels', 'stories', 'explore', 'tv']);

export function normalizeInstagramHandle(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  const fromUrl = PROFILE_URL.exec(text);
  if (fromUrl && RESERVED_SEGMENTS.has(fromUrl[1].toLowerCase())) return null;
  const handle = (fromUrl ? fromUrl[1] : text).replace(/^@/, '');
  return HANDLE.test(handle) ? handle : null;
}

// 서버가 받는 값과 같게 맞춘다: 소문자 http(s)로 시작하고 공백이 없어야 한다.
const ORDER_URL = /^https?:\/\/\S+$/;
const ORDER_URL_MAX = 2000;

function parseCoordinate(raw: string, limit: number): number | null {
  const text = raw.trim();
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  return Math.abs(value) <= limit ? value : null;
}

type StoreFormInput = {
  name: string;
  address: string;
  lat: string;
  lng: string;
  instagram: string;
  orderUrl: string;
  areaIds: number[];
};

type StoreFormValue = {
  name: string;
  address: string;
  lat: number;
  lng: number;
  instagramHandle?: string;
  orderUrl?: string;
  areaIds: number[];
};

export function parseStoreForm(
  input: StoreFormInput,
): { ok: true; value: StoreFormValue } | { ok: false; message: string } {
  const name = input.name.trim();
  if (!name) return { ok: false, message: '매장 이름을 입력하세요' };
  const address = input.address.trim();
  if (!address) return { ok: false, message: '주소를 입력하세요' };
  const lat = parseCoordinate(input.lat, 90);
  if (lat === null) return { ok: false, message: LAT_MESSAGE };
  const lng = parseCoordinate(input.lng, 180);
  if (lng === null) return { ok: false, message: LNG_MESSAGE };

  const value: StoreFormValue = { name, address, lat, lng, areaIds: input.areaIds };
  if (input.instagram.trim()) {
    const handle = normalizeInstagramHandle(input.instagram);
    if (handle === null) return { ok: false, message: '인스타그램 계정 형식이 올바르지 않습니다' };
    value.instagramHandle = handle;
  }
  const orderUrl = input.orderUrl.trim();
  if (orderUrl) {
    if (!ORDER_URL.test(orderUrl)) return { ok: false, message: '예약·주문 링크는 http:// 또는 https://로 시작해야 합니다' };
    if (orderUrl.length > ORDER_URL_MAX) return { ok: false, message: '예약·주문 링크는 2000자 이하여야 합니다' };
    value.orderUrl = orderUrl;
  }
  return { ok: true, value };
}

export type StoreEditPatch = {
  name?: string;
  address?: string;
  lat?: number;
  lng?: number;
  instagramHandle?: string;
  orderUrl?: string;
  areaIds?: number[];
};

// 바뀐 필드만 담은 PATCH 본문을 만든다.
export function buildStorePatch(
  original: AdminStore,
  form: StoreFormInput,
): { ok: true; patch: StoreEditPatch } | { ok: false; message: string } {
  const parsed = parseStoreForm(form);
  if (!parsed.ok) return parsed;
  const v = parsed.value;
  const patch: StoreEditPatch = {};
  if (v.name !== original.name.trim()) patch.name = v.name;
  if (v.address !== original.address.trim()) patch.address = v.address;
  if (v.lat !== original.lat) patch.lat = v.lat;
  if (v.lng !== original.lng) patch.lng = v.lng;
  if (v.instagramHandle === undefined) {
    if (original.instagramHandle) patch.instagramHandle = '';
  } else if (v.instagramHandle !== original.instagramHandle) {
    patch.instagramHandle = v.instagramHandle;
  }
  if (v.orderUrl === undefined) {
    if (original.orderUrl) patch.orderUrl = '';
  } else if (v.orderUrl !== original.orderUrl) {
    patch.orderUrl = v.orderUrl;
  }
  const before = new Set(original.areaIds);
  const after = new Set(v.areaIds);
  if (before.size !== after.size || [...after].some((id) => !before.has(id))) patch.areaIds = [...after];
  if (Object.keys(patch).length === 0) return { ok: false, message: '바뀐 내용이 없습니다' };
  return { ok: true, patch };
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LAT_MESSAGE = '위도는 -90에서 90 사이의 숫자여야 합니다';
const LNG_MESSAGE = '경도는 -180에서 180 사이의 숫자여야 합니다';

export function parseAreaForm(input: {
  slug: string;
  name: string;
  centerLat: string;
  centerLng: string;
}):
  | { ok: true; value: { slug: string; name: string; centerLat: number; centerLng: number } }
  | { ok: false; message: string } {
  const slug = input.slug.trim();
  if (!SLUG.test(slug)) return { ok: false, message: 'slug는 영문 소문자, 숫자, 하이픈만 쓸 수 있습니다' };
  const name = input.name.trim();
  if (!name) return { ok: false, message: '상권 이름을 입력하세요' };
  const centerLat = parseCoordinate(input.centerLat, 90);
  if (centerLat === null) return { ok: false, message: LAT_MESSAGE };
  const centerLng = parseCoordinate(input.centerLng, 180);
  if (centerLng === null) return { ok: false, message: LNG_MESSAGE };
  return { ok: true, value: { slug, name, centerLat, centerLng } };
}

// 공개 중이거나 한 번이라도 공개한 매장은 서버가 삭제를 거절한다(409). 화면에서는 버튼을 숨긴다.
export function isStoreDeletable(store: Pick<AdminStore, 'published' | 'everPublished'>): boolean {
  return !store.published && !store.everPublished;
}

/** 상권 목록을 다시 읽은 뒤, 이미 지워진 상권의 id는 선택에서 뺀다. 바뀐 게 없으면 같은 배열을 돌려준다. */
export function pruneAreaIds(selected: number[], areas: { id: number }[]): number[] {
  const existing = new Set(areas.map((a) => a.id));
  const kept = selected.filter((id) => existing.has(id));
  return kept.length === selected.length ? selected : kept;
}
