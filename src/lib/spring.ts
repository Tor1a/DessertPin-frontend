import 'server-only';
import type { PublicMenu } from './types';

function origin(): string {
  return process.env.SPRING_ORIGIN || 'http://localhost:8081';
}

// 2xx가 아니거나 연결에 실패하면 throw한다. 빈 목록으로 바꾸지 않아 이전 캐시가 유지된다.
export async function fetchPublicMenus(): Promise<PublicMenu[]> {
  const res = await fetch(`${origin()}/api/public/menus`);
  if (!res.ok) {
    throw new Error(`공개 메뉴 목록 조회 실패: HTTP ${res.status}`);
  }
  return (await res.json()) as PublicMenu[];
}

// 404만 null이다. 그 밖의 오류는 throw한다.
export async function fetchPublicMenu(slug: string): Promise<PublicMenu | null> {
  const res = await fetch(`${origin()}/api/public/menus/${encodeURIComponent(slug)}`);
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`공개 메뉴 조회 실패(${slug}): HTTP ${res.status}`);
  }
  return (await res.json()) as PublicMenu;
}
