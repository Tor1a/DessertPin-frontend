const HANDLE = /^[A-Za-z0-9._]{1,30}$/;
const PROFILE_URL = /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]+)/i;

export function normalizeInstagramHandle(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  const fromUrl = PROFILE_URL.exec(text);
  const handle = (fromUrl ? fromUrl[1] : text).replace(/^@/, '');
  return HANDLE.test(handle) ? handle : null;
}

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
  areaIds: number[];
};

type StoreFormValue = {
  name: string;
  address: string;
  lat: number;
  lng: number;
  instagramHandle?: string;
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
  if (lat === null) return { ok: false, message: '위도는 -90에서 90 사이의 숫자여야 합니다' };
  const lng = parseCoordinate(input.lng, 180);
  if (lng === null) return { ok: false, message: '경도는 -180에서 180 사이의 숫자여야 합니다' };

  const value: StoreFormValue = { name, address, lat, lng, areaIds: input.areaIds };
  if (input.instagram.trim()) {
    const handle = normalizeInstagramHandle(input.instagram);
    if (handle === null) return { ok: false, message: '인스타그램 계정 형식이 올바르지 않습니다' };
    value.instagramHandle = handle;
  }
  return { ok: true, value };
}
