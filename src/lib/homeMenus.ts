import 'server-only';
import { fetchHome, fetchPublicAreas } from './spring';
import type { HomeData, PublicArea } from './types';

export async function loadHome(): Promise<HomeData> {
  try {
    return await fetchHome();
  } catch (e) {
    // 빌드 단계에서만 Spring에 닿지 못해도 빈 홈으로 빌드한다. 실행 중의 실패는 그대로 올린다.
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return { trending: [], newlyTrending: [], arrivals: [], tracking: [] };
    }
    throw e;
  }
}

export async function loadAreas(): Promise<PublicArea[]> {
  try {
    return await fetchPublicAreas();
  } catch (e) {
    // loadHome과 같은 이유로 빌드 단계의 실패만 삼킨다.
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return [];
    }
    throw e;
  }
}
