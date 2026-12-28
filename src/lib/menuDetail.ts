import { kstDay } from './publicFormat';
import type { AdminMenuDetail, MenuSignal, MenuStatus, SignalType, TermRelation } from './types';

export const SIGNAL_LABELS: Record<SignalType, string> = {
  SUPPLY: '공급(매장 출시)',
  EXTERNAL_DEMAND: '외부 수요(검색 추이)',
  INTERNAL_DEMAND: '내부 수요(자체 검색·요청)',
  OBSERVATION: '직접 관찰',
};

export const RELATION_LABELS: Record<TermRelation, string> = {
  ALIAS: '표기 변형',
  RELATED_BRAND: '관련 브랜드',
};

const NEEDS_SOURCE: SignalType[] = ['SUPPLY', 'OBSERVATION'];
const MAX_NOTE = 500;
const TRENDING_WARN_AT = 5;

type SignalFormInput = {
  signalType: SignalType;
  sourceKey: string;
  evidenceUrl: string;
  note: string;
  observedOn: string;
};
export type SignalPayload = {
  signalType: SignalType;
  sourceKey?: string;
  evidenceUrl?: string;
  note?: string;
  observedAt: string;
};

export function parseSignalForm(
  input: SignalFormInput,
  today: string,
): { ok: true; value: SignalPayload } | { ok: false; message: string } {
  const sourceKey = input.sourceKey.trim();
  const evidenceUrl = input.evidenceUrl.trim();
  const note = input.note.trim();

  if (NEEDS_SOURCE.includes(input.signalType) && !sourceKey) {
    return { ok: false, message: '공급과 직접 관찰 신호는 출처를 적어야 합니다' };
  }
  if (!input.observedOn) return { ok: false, message: '처음 올라온 날짜를 고르세요' };
  if (input.observedOn > today) return { ok: false, message: '처음 올라온 날짜는 오늘 이후일 수 없습니다' };
  if (evidenceUrl && !/^https?:\/\/.+/.test(evidenceUrl)) {
    return { ok: false, message: '링크는 http:// 또는 https://로 시작해야 합니다' };
  }
  if (note.length > MAX_NOTE) return { ok: false, message: `메모는 ${MAX_NOTE}자 이하여야 합니다` };

  // 오늘이면 자정으로 보내 미래 시각이 되지 않게 하고, 지난 날짜는 정오로 둔다.
  const time = input.observedOn === today ? '00:00:00' : '12:00:00';
  const value: SignalPayload = { signalType: input.signalType, observedAt: `${input.observedOn}T${time}+09:00` };
  if (sourceKey) value.sourceKey = sourceKey;
  if (evidenceUrl) value.evidenceUrl = evidenceUrl;
  if (note) value.note = note;
  return { ok: true, value };
}

export function promotionHint(detail: AdminMenuDetail): string {
  if (detail.status !== 'CANDIDATE') return '';
  if (detail.promotable) return '신호 조건을 채웠습니다. 유행으로 올릴 수 있습니다.';
  const current = detail.qualifiedSignalTypes.map((t) => SIGNAL_LABELS[t]).join(', ') || '없음';
  return `서로 다른 종류의 신호가 2종 이상 모이면 유행으로 올릴 수 있습니다. (만료·중복 제외) 현재 인정된 신호: ${current}`;
}

export function standingLabel(s: Pick<MenuSignal, 'standing' | 'expiresAt' | 'duplicateOfId'>): string {
  if (s.standing === 'DUPLICATE') {
    return s.duplicateOfId === null ? '중복' : `중복 · #${s.duplicateOfId}와 같은 근거`;
  }
  const day = s.expiresAt === null ? '' : kstDay(s.expiresAt);
  return s.standing === 'COUNTED' ? `인정 · ${day}까지` : `만료 · ${day}`;
}

export function isExcluded(s: Pick<MenuSignal, 'standing'>): boolean {
  return s.standing !== 'COUNTED';
}

export function trendingLimitWarning(trendingCount: number): string | null {
  if (trendingCount < TRENDING_WARN_AT) return null;
  return `유행 중인 메뉴가 ${trendingCount}개입니다. 동시에 3~5개로 유지하는 것을 권합니다.`;
}

export function isDeletable(status: MenuStatus): boolean {
  return status === 'CANDIDATE';
}
