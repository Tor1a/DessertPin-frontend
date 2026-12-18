import 'server-only';
import type { PublicMenu } from './types';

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

// slug 형식이 아니면 Spring을 부르지 않고 null이다. 404도 null이고, 그 밖의 오류는 throw한다.
export async function fetchPublicMenu(slug: string): Promise<PublicMenu | null> {
  if (slug.length > 60 || !SLUG_PATTERN.test(slug)) {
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
