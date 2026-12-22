import 'server-only';
import type { AreaMenuData, HomeData, MenuPlaces, PublicMenu, SearchData } from './types';

function origin(): string {
  return process.env.SPRING_ORIGIN || 'http://localhost:8081';
}

// 2xx가 아니거나 연결에 실패하면 throw한다. 빈 목록으로 바꾸지 않아 이전 캐시가 유지된다.
export async function fetchPublicMenus(status?: 'TRENDING' | 'STEADY' | 'FADING'): Promise<PublicMenu[]> {
  const query = status ? `?status=${status}` : '';
  const res = await fetch(`${origin()}/api/public/menus${query}`);
  if (!res.ok) {
    throw new Error(`공개 메뉴 목록 조회 실패: HTTP ${res.status}`);
  }
  return (await res.json()) as PublicMenu[];
}

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function isSlug(slug: string): boolean {
  return slug.length <= 60 && SLUG_PATTERN.test(slug);
}

// slug 형식이 아니면 Spring을 부르지 않고 null이다. 404도 null이고, 그 밖의 오류는 throw한다.
export async function fetchPublicMenu(slug: string): Promise<PublicMenu | null> {
  if (!isSlug(slug)) {
    return null;
  }
  const res = await fetch(`${origin()}/api/public/menus/${encodeURIComponent(slug)}`);
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`공개 메뉴 조회 실패(${slug}): HTTP ${res.status}`);
  }
  return (await res.json()) as PublicMenu;
}

async function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${origin()}${path}`, init);
  if (!res.ok) {
    throw new Error(`공개 API 조회 실패(${path.split('?')[0]}): HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

async function getJsonOrNull<T>(path: string): Promise<T | null> {
  const res = await fetch(`${origin()}${path}`);
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`공개 API 조회 실패(${path}): HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function fetchHome(): Promise<HomeData> {
  return getJson<HomeData>('/api/public/home');
}

export async function fetchMenuPlaces(slug: string): Promise<MenuPlaces | null> {
  if (!isSlug(slug)) {
    return null;
  }
  return getJsonOrNull<MenuPlaces>(`/api/public/menus/${slug}/places`);
}

export async function fetchAreaMenu(areaSlug: string, menuSlug: string): Promise<AreaMenuData | null> {
  if (!isSlug(areaSlug) || !isSlug(menuSlug)) {
    return null;
  }
  return getJsonOrNull<AreaMenuData>(`/api/public/areas/${areaSlug}/menus/${menuSlug}`);
}

// 검색은 요청마다 기록되어야 하므로 캐시하지 않는다. 오류 메시지에 검색어를 남기지 않는다.
export async function searchMenus(q: string): Promise<SearchData> {
  return getJson<SearchData>(`/api/public/search?q=${encodeURIComponent(q)}`, { cache: 'no-store' });
}
