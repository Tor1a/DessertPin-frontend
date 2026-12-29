import { describe, expect, it } from 'vitest';
import { coverageLine } from './coverage';

describe('coverageLine', () => {
  it('상권 이름, 전체 매장 수, 분류별 수를 한 줄로 적는다', () => {
    expect(
      coverageLine({
        areaId: 1,
        areaName: '강남역',
        total: 12,
        listed: 3,
        notPublic: 1,
        ended: 1,
        notFound: 4,
        unchecked: 3,
      }),
    ).toBe('강남역 · 12곳: 공개 판매 3 · 미공개 1 · 판매 종료 1 · 못 찾음 4 · 미조사 3');
  });
});
