import type { MenuTrend } from './types';

// 소수 첫째 자리까지 버림: 1.96을 "2.0배"로 올려 2.0 기준과 어긋나 보이지 않게 한다.
const ratioText = (ratio: number) => `${(Math.floor(ratio * 10 + 1e-9) / 10).toFixed(1)}배`;

export function riseLabel(t: Pick<MenuTrend, 'recentAvg' | 'baselineAvg' | 'riseRatio' | 'rising'>): string {
  if (t.rising) {
    return t.riseRatio === null ? '급상승 (직전 4주 검색 없음)' : `급상승 (${ratioText(t.riseRatio)})`;
  }
  if (t.recentAvg === 0 && t.baselineAvg === 0) return '검색 없음';
  return t.riseRatio === null ? '변화 없음' : `변화 없음 (${ratioText(t.riseRatio)})`;
}

const DAY_MS = 86_400_000;

export function weekRows(t: Pick<MenuTrend, 'startDate' | 'weeklyAverages'>): { weekStart: string; average: string }[] {
  const start = Date.parse(`${t.startDate}T00:00:00Z`);
  return t.weeklyAverages.map((avg, i) => ({
    weekStart: new Date(start + i * 7 * DAY_MS).toISOString().slice(0, 10),
    average: avg.toFixed(1),
  }));
}

export function refreshNotice(t: Pick<MenuTrend, 'rising' | 'signalRecorded'>): string {
  if (!t.rising) return '급상승이 아니어서 신호를 기록하지 않았습니다.';
  return t.signalRecorded
    ? '급상승으로 판정해 외부 수요 신호를 기록했습니다.'
    : '급상승이지만 최근 28일 안에 이미 기록한 신호가 있어 새로 기록하지 않았습니다.';
}
