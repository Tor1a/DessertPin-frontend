import { monthDay } from './publicFormat';
import type { CandidateMatch, SearchDecisionAction, SearchOrigin } from './types';

const LABELS: Record<SearchDecisionAction, string> = {
  REGISTERED: '후보 등록',
  ALIASED: '별칭 연결',
  EVIDENCE: '근거 추가',
  DISMISSED: '무시',
};

export function decisionLabel(action: SearchDecisionAction): string {
  return LABELS[action];
}

export function searchOriginLine(o: SearchOrigin): string {
  return `검색어 '${o.query}' ${o.searchesAtDecision}회 · ${monthDay(o.decidedAt)} ${decisionLabel(o.action)}`;
}

// 근거는 후보 메뉴에만 붙일 수 있다. 발견 단어는 아직 메뉴가 아니라서 뺀다.
export function evidenceTargets(candidates: CandidateMatch[]): CandidateMatch[] {
  return candidates.filter((c) => c.kind === 'MENU');
}

// 목록을 다시 읽은 뒤, 작성 중인 폼은 그 검색어 줄이 남아 있을 때만 유지한다.
export function keepOpen<T extends { query: string }>(open: T | null, searches: { query: string }[]): T | null {
  return open && searches.some((s) => s.query === open.query) ? open : null;
}
