import type { MenuStatus } from './types';

// 백엔드의 허용 전이와 같은 목록. 프런트에서는 이 한 곳에서만 정의한다.
export const NEXT_STATUSES: Record<MenuStatus, MenuStatus[]> = {
  CANDIDATE: ['TRENDING'],
  TRENDING: ['STEADY', 'FADING'],
  STEADY: ['FADING'],
  FADING: ['ARCHIVED', 'TRENDING'],
  ARCHIVED: ['TRENDING'],
};
