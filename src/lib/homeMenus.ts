import 'server-only';
import { fetchPublicMenus } from './spring';
import type { PublicMenu } from './types';

export async function loadHomeMenus(): Promise<PublicMenu[]> {
  try {
    return await fetchPublicMenus('TRENDING');
  } catch (e) {
    // 빌드 단계에서만 Spring에 닿지 못해도 빈 목록으로 빌드한다. 실행 중의 실패는 그대로 올린다.
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return [];
    }
    throw e;
  }
}
