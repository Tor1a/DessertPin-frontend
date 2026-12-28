import 'server-only';
import { fetchHome } from './spring';
import type { HomeData } from './types';

export async function loadHome(): Promise<HomeData> {
  try {
    return await fetchHome();
  } catch (e) {
    // 빌드 단계에서만 Spring에 닿지 못해도 빈 홈으로 빌드한다. 실행 중의 실패는 그대로 올린다.
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return { newlyTrending: [], arrivals: [], tracking: [] };
    }
    throw e;
  }
}
