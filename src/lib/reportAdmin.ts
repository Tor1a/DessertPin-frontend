import type { ReportKind } from './report';
import type { ReportGroup } from './types';

const KIND_LABELS: Record<ReportKind, string> = { NEW_STORE: '신규 판매처', ENDED: '판매 종료' };

export const reportKindLabel = (kind: ReportKind): string => KIND_LABELS[kind];

export function groupTitle(group: ReportGroup): string {
  if (group.storeId) return group.storeName ?? '';
  const area = group.areaName ? ` (${group.areaName})` : '';
  return `새 매장: ${group.storeName}${area}`;
}

export function reportersLine(group: ReportGroup): string {
  return `제보자 ${group.reporters}명 · ${group.count}건`;
}

// 제보 링크는 방문자가 적은 값이라 http(s)만 링크로 만든다.
export function safeLink(url: string | null): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}
