import { monthDay, STATUS_LABELS } from './publicFormat';
import type { MenuStatus, PublicStatusChange } from './types';

export type StatusHistoryItem = { key: string; date: string; label: string; reason: string | null };

// 현재 단계 하나뿐인 이력은 상태 라벨과 같은 말이라 보여주지 않는다.
export function statusHistoryItems(history: PublicStatusChange[], current: MenuStatus): StatusHistoryItem[] {
  if (history.length <= 1 && history.every((change) => change.status === current)) {
    return [];
  }
  return history.map((change) => ({
    key: `${change.changedAt}-${change.status}`,
    date: monthDay(change.changedAt),
    label: change.firstPublic ? '유행 중으로 공개' : STATUS_LABELS[change.status],
    reason: change.reason,
  }));
}
