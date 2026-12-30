import { describe, expect, it } from 'vitest';
import { storeSummary } from './trendingCards';

describe('storeSummary', () => {
  it('판매 매장 수를 쓴다', () => {
    expect(storeSummary({ storeCount: 9 })).toBe('매장 9곳');
  });

  it('판매처가 없으면 조사 중이라고 쓴다', () => {
    expect(storeSummary({ storeCount: 0 })).toBe('판매처 조사 중');
  });
});
