import { describe, expect, it } from 'vitest';
import { trendBars } from './trendChart';
import type { SearchEvidence } from './types';

const search = (avgs: number[]): SearchEvidence => ({
  recentAvg: 5,
  baselineAvg: 2,
  riseRatio: 2.5,
  recentFrom: '2026-12-21',
  recentTo: '2026-12-27',
  source: 'naver-datalab',
  weekly: avgs.map((avg) => ({ from: '2026-11-02', to: '2026-11-08', avg })),
});

describe('trendBars', () => {
  it('검색 근거가 없으면 null', () => {
    expect(trendBars(null)).toBeNull();
  });

  it('주간 값이 비었으면 null', () => {
    expect(trendBars(search([]))).toBeNull();
  });

  it('모든 주가 0이면 null', () => {
    expect(trendBars(search([0, 0, 0, 0, 0, 0, 0, 0]))).toBeNull();
  });

  it('최댓값을 100으로 한 높이를 주고 마지막 주만 최신으로 표시한다', () => {
    const bars = trendBars(search([0, 0, 0, 0, 0, 0, 4, 8]))!;
    expect(bars.map((b) => b.heightPct)).toEqual([0, 0, 0, 0, 0, 0, 50, 100]);
    expect(bars.map((b) => b.latest)).toEqual([false, false, false, false, false, false, false, true]);
  });

  it('주 시작일을 M/D로 적고 원래 값은 그대로 둔다', () => {
    expect(trendBars(search([3]))).toEqual([
      { from: '2026-11-02', to: '2026-11-08', avg: 3, label: '11/2', heightPct: 100, latest: true },
    ]);
  });
});
