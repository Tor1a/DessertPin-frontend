import { monthDay } from './publicFormat';
import type { DiscoveryList, DiscoveryOrigin, DiscoveryRun } from './types';

const COLLECT_PROBLEM: Partial<Record<DiscoveryRun['collectStatus'], string>> = {
  AUTH_FAILED: '네이버 API 키를 확인해 주세요.',
  RATE_LIMITED: '네이버 호출 한도를 넘었습니다.',
  FAILED: '네이버에서 글을 가져오지 못했습니다.',
  SKIPPED: '네이버 API 키가 없어 글을 가져오지 않았습니다.',
};

const CLASSIFY_PROBLEM: Partial<Record<DiscoveryRun['classifyStatus'], string>> = {
  FAILED: '분류기에 연결하지 못했습니다. 분류되지 않은 단어는 다음 실행에서 다시 시도합니다.',
  SKIPPED: '분류기 주소가 설정되지 않았습니다.',
};

export function runNotice(list: DiscoveryList): string {
  if (list.running) return '실행 중입니다. 끝나면 목록이 자동으로 바뀝니다.';
  const run = list.lastRun;
  if (run === null) return '아직 실행한 적이 없습니다.';
  const problems = [COLLECT_PROBLEM[run.collectStatus], CLASSIFY_PROBLEM[run.classifyStatus]].filter(
    (p): p is string => p !== undefined,
  );
  const counts = `새 글 ${run.newPosts}건, 분류한 단어 ${run.termsClassified}개`;
  if (problems.length > 0) return `${problems.join(' ')} ${counts}`;
  return counts;
}

const ORIGIN_DECISION_LABELS: Record<DiscoveryOrigin['decision'], string> = {
  PENDING: '처리 대기',
  REGISTERED: '등록',
  MERGED: '병합',
  DISMISSED: '무시',
};

export function discoveryOriginLine(o: DiscoveryOrigin): string {
  return `블로그 '${o.term}' 글 ${o.postCount}건 · ${monthDay(o.firstSeenDate)} 처음 발견 · ${ORIGIN_DECISION_LABELS[o.decision]}`;
}

export function changeLabel(recent: number, previous: number): string {
  if (previous === 0) return '새로 등장';
  if (recent > previous) return `+${recent - previous}`;
  if (recent === previous) return '변화 없음';
  return `-${previous - recent}`;
}

// 한글 이름에서는 slug를 만들 수 없으므로 빈 문자열을 돌려주고, 운영자가 직접 입력한다.
export function slugHint(name: string): string {
  const trimmed = name.trim();
  if (!/^[A-Za-z0-9 -]+$/.test(trimmed)) return '';
  return trimmed
    .toLowerCase()
    .split(/[ -]+/)
    .filter(Boolean)
    .join('-');
}

export function decisionErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'DISCOVERY_ALREADY_DECIDED':
      return '이미 처리된 후보입니다. 새로고침해 주세요.';
    case 'DISCOVERY_NOT_FOUND':
      return '후보를 찾을 수 없습니다.';
    case 'DISCOVERY_ALREADY_RUNNING':
      return '이미 실행 중입니다.';
    default:
      return '처리하지 못했습니다.';
  }
}
