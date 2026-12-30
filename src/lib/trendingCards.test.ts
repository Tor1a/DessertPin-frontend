import { describe, expect, it } from 'vitest';
import { areaSummary, storeSummary } from './trendingCards';

const area = (name: string, storeCount: number) => ({ slug: name, name, storeCount });

describe('storeSummary', () => {
  it('판매 매장 수를 쓴다', () => {
    expect(storeSummary({ storeCount: 9 })).toBe('매장 9곳');
  });

  it('판매처가 없으면 조사 중이라고 쓴다', () => {
    expect(storeSummary({ storeCount: 0 })).toBe('판매처 조사 중');
  });
});

describe('areaSummary', () => {
  it('상권과 매장 수를 순서대로 잇는다', () => {
    expect(areaSummary({ areas: [area('홍대', 4), area('강남', 3)], areaCount: 2 })).toBe('홍대 4 · 강남 3');
  });

  it('보이지 않는 상권 수를 덧붙인다', () => {
    expect(areaSummary({ areas: [area('홍대', 4), area('강남', 3), area('성수', 1)], areaCount: 5 })).toBe(
      '홍대 4 · 강남 3 · 성수 1 외 2곳',
    );
  });

  it('상권이 없으면 null이다', () => {
    expect(areaSummary({ areas: [], areaCount: 0 })).toBeNull();
  });
});
