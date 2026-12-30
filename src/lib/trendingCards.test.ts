import { describe, expect, it } from 'vitest';
import { regionAreas, storeSummary } from './trendingCards';

const area = (name: string, storeCount: number) => ({ slug: name, name, storeCount });

describe('storeSummary', () => {
  it('판매 매장 수를 쓴다', () => {
    expect(storeSummary({ storeCount: 9 })).toBe('매장 9곳');
  });

  it('판매처가 없으면 조사 중이라고 쓴다', () => {
    expect(storeSummary({ storeCount: 0 })).toBe('판매처 조사 중');
  });
});

describe('regionAreas', () => {
  it('판매 상권을 모두 순서대로 잇는다', () => {
    const region = {
      name: '서울',
      storeCount: 12,
      otherStoreCount: 0,
      areas: [area('성수', 8), area('홍대·연남', 3), area('건대', 1)],
    };
    expect(regionAreas(region)).toBe('성수 8 · 홍대·연남 3 · 건대 1');
  });

  it('상권 없는 매장은 끝에 그 외로 붙인다', () => {
    const region = { name: '서울', storeCount: 4, otherStoreCount: 2, areas: [area('성수', 2)] };
    expect(regionAreas(region)).toBe('성수 2 · 그 외 2');
  });

  it('상권이 하나도 없으면 그 외만 쓴다', () => {
    expect(regionAreas({ name: '경기', storeCount: 1, otherStoreCount: 1, areas: [] })).toBe('그 외 1');
  });
});
