import { daysAgo, monthDay } from './publicFormat';
import { reportKindLabel } from './reportAdmin';
import { progressLine } from './signalProgress';
import type {
  BlogRecheckRun,
  DashboardRecheck,
  NearPromotion,
  NoStoreView,
  Recheck,
  RisingUnsurveyed,
  SurveyCounts,
  SurveyListing,
  TodoReason,
} from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

// 조사한 적이 없으면 기한도 없다. 날수는 달력 날짜가 아니라 시간 차이로 센다.
export function dueLabel(lastCheckedAt: string | null, dueAt: string | null, now: string): string {
  if (lastCheckedAt === null || dueAt === null) {
    return '미조사';
  }
  const remaining = Date.parse(dueAt) - Date.parse(now);
  const days = Math.floor(Math.abs(remaining) / DAY_MS);
  if (days === 0) {
    return '오늘까지';
  }
  return remaining < 0 ? `${days}일 지남` : `${days}일 남음`;
}

// dueLabel 결과 중 지금 조사해야 하는 것. 정기 조사를 한 적이 없는 매장도 기한이 된 것으로 본다.
export function isDueNow(label: string): boolean {
  return label === '미조사' || label.endsWith('지남');
}

export function emptySurveyTitle(storeCount: number, todoOnly: boolean): string | null {
  if (storeCount > 0) return null;
  return todoOnly ? '할 일이 없어요' : '조사 대상 매장이 없어요';
}

export function surveyCountsLabel(c: SurveyCounts, todoOnly: boolean): string {
  if (todoOnly) return `할 일 ${c.todo} · 전체 ${c.total}`;
  return `미조사 ${c.unchecked} · 기한 지남 ${c.overdue} · 전체 ${c.total}`;
}

export function blogRecheckLine(r: BlogRecheckRun): string {
  return `확인 ${r.verified} · 숨김 ${r.hidden} · 다시 보임 ${r.revived} · 검색 ${r.searches}/${r.dailyLimit}`;
}

const BLOG_RECHECK_ERRORS: Record<string, string> = {
  NAVER_KEY_MISSING: '네이버 API 키가 없어요',
  AUTH_FAILED: '네이버 API 인증에 실패했어요',
  TOO_MANY_ERRORS: '검색 오류가 이어져 멈췄어요',
};

export function blogRecheckErrorLine(error: string | null): string | null {
  if (!error) return null;
  return BLOG_RECHECK_ERRORS[error] ?? `실행 오류: ${error}`;
}

export function noStoreViewLine(v: NoStoreView): string {
  return `${v.areaName} · ${v.menuName} — 요청 ${v.requesters}명 · 조회 ${v.visitors}명`;
}

export function nearPromotionLine(n: NearPromotion): string {
  return `${n.name} — ${progressLine(n.progress)} · ${monthDay(n.earliestExpiry)} 만료`;
}

export function risingUnsurveyedLine(m: RisingUnsurveyed): string {
  return m.riseRatio === null ? `${m.name} · 검색 급상승` : `${m.name} · 검색 ${m.riseRatio.toFixed(1)}배`;
}

export function recheckLine(r: Pick<DashboardRecheck, 'storeName' | 'menuName' | 'kind'>): string {
  return `${r.storeName} · ${r.menuName} · ${reportKindLabel(r.kind)} 제보`;
}

// 같은 메뉴 이름은 한 번만 적는다. 정보 수정은 무엇을 볼지 다르므로 종류를 함께 적는다.
export function recheckBadge(rechecks: (Pick<Recheck, 'menuName'> & Partial<Pick<Recheck, 'kind'>>)[] = []): string | null {
  if (rechecks.length === 0) return null;
  const names = rechecks.map((r) => (r.kind === 'CHANGE' ? `${r.menuName}(${reportKindLabel(r.kind)})` : r.menuName));
  return `제보 재확인: ${[...new Set(names)].join(', ')}`;
}

// 제보는 recheckBadge 문구(recheckText)가 이미 알려 주므로, 그 문구가 없을 때만 적는다.
export function todoBadges(reasons: TodoReason[], recheckText: string | null = null): string[] {
  const labels: Record<TodoReason, string> = { AUTO_HIDDEN: '자동 숨김', REPORT: '제보', FREQUENT: '자주 확인' };
  return reasons.filter((r) => r !== 'REPORT' || recheckText === null).map((r) => labels[r]);
}

// 블로그 검색이 확인일을 갱신한 기록만 알려 준다. 날수는 한국 날짜 차이다.
export function verifiedSourceLabel(
  verifiedBy: SurveyListing['verifiedBy'],
  lastVerifiedAt: string | null,
  now: string,
): string | null {
  if (verifiedBy !== 'AUTO' || lastVerifiedAt === null) return null;
  const days = daysAgo(lastVerifiedAt, now);
  return `블로그 자동 확인 · ${days <= 0 ? '오늘' : `${days}일 전`}`;
}

// 할 일 필터는 기본으로 켜져 있고 주소에 due=0이 있을 때만 끈다.
export function parseDueParam(value: string | null): boolean {
  return value !== '0';
}
