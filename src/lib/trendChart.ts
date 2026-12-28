import type { SearchEvidence } from './types';

export type TrendBar = { from: string; to: string; avg: number; label: string; heightPct: number; latest: boolean };

function shortDay(day: string): string {
  const [, month, date] = day.split('-');
  return `${Number(month)}/${Number(date)}`;
}

// 검색 근거가 없거나 모든 주가 0이면 그릴 것이 없어 null이다.
export function trendBars(search: SearchEvidence | null): TrendBar[] | null {
  const weekly = search?.weekly ?? [];
  const max = Math.max(0, ...weekly.map((week) => week.avg));
  if (max === 0) {
    return null;
  }
  return weekly.map((week, i) => ({
    ...week,
    label: shortDay(week.from),
    heightPct: Math.round((week.avg / max) * 100),
    latest: i === weekly.length - 1,
  }));
}
