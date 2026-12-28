import { describe, expect, it } from 'vitest';
import { STATUS_LABELS } from './publicFormat';
import { statusHistoryItems } from './statusHistory';
import type { PublicStatusChange } from './types';

const change = (over: Partial<PublicStatusChange> = {}): PublicStatusChange => ({
  status: 'TRENDING',
  changedAt: '2026-12-02T16:00:00Z',
  reason: null,
  firstPublic: false,
  ...over,
});

describe('statusHistoryItems', () => {
  it('이력이 없으면 빈 배열', () => {
    expect(statusHistoryItems([], 'TRENDING')).toEqual([]);
  });

  it('이력이 1건이고 현재 단계와 같으면 빈 배열', () => {
    expect(statusHistoryItems([change({ firstPublic: true })], 'TRENDING')).toEqual([]);
  });

  it('이력이 1건이어도 현재 단계와 다르면 보여준다', () => {
    expect(statusHistoryItems([change()], 'STEADY')).toHaveLength(1);
  });

  it('최초 공개는 "유행 중으로 공개", 그 밖에는 단계 이름을 적고 순서를 유지한다', () => {
    const items = statusHistoryItems(
      [
        change({ status: 'STEADY', changedAt: '2026-12-20T00:00:00Z', reason: '검색이 안정됐어요' }),
        change({ firstPublic: true }),
      ],
      'STEADY',
    );
    expect(items.map(({ date, label, reason }) => ({ date, label, reason }))).toEqual([
      { date: '12월 20일', label: STATUS_LABELS.STEADY, reason: '검색이 안정됐어요' },
      { date: '12월 3일', label: '유행 중으로 공개', reason: null },
    ]);
    expect(new Set(items.map((item) => item.key)).size).toBe(2);
  });
});
