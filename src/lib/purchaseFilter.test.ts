import { describe, expect, it } from 'vitest';
import { FILTER_LABELS, FILTER_MODES, availableModes, filterByModes } from './purchaseFilter';
import type { PurchaseMode } from './types';

const store = (name: string, ...modes: PurchaseMode[]) => ({
  name,
  offerings: modes.map((purchaseMode) => ({ displayName: null, price: null, purchaseMode, saleNote: null, sourceUrl: null })),
});

const walkIn = store('방문', 'WALK_IN');
const mixed = store('혼합', 'WALK_IN', 'DELIVERY_ONLY');
const reserve = store('예약', 'RESERVATION');
const delivery = store('배달', 'DELIVERY_ONLY');
const unknown1 = store('미확인1', 'UNKNOWN');
const unknown2 = store('미확인2', 'UNKNOWN', 'UNKNOWN');
const all = [walkIn, mixed, reserve, delivery, unknown1, unknown2];
const names = (stores: { name: string }[]) => stores.map((s) => s.name);

describe('FILTER_MODES', () => {
  it('칩 순서와 문구', () => {
    expect(FILTER_MODES.map((mode) => FILTER_LABELS[mode])).toEqual(['방문 구매', '예약', '배달']);
  });
});

describe('filterByModes', () => {
  it('고른 방식이 없으면 원본 그대로, 빠진 수 0', () => {
    const result = filterByModes(all, []);
    expect(result.stores).toBe(all);
    expect(result.unknownExcluded).toBe(0);
  });

  it('방문 구매만 고르면 다른 방식도 함께 파는 매장이 포함된다', () => {
    expect(names(filterByModes(all, ['WALK_IN']).stores)).toEqual(['방문', '혼합']);
  });

  it('여러 방식을 고르면 합집합', () => {
    expect(names(filterByModes(all, ['RESERVATION', 'DELIVERY_ONLY']).stores)).toEqual(['혼합', '예약', '배달']);
  });

  it('판매 방식이 모두 미확인이라 빠진 매장만 센다', () => {
    expect(filterByModes(all, ['WALK_IN']).unknownExcluded).toBe(2);
    expect(filterByModes([unknown1, unknown2], ['WALK_IN'])).toEqual({ stores: [], unknownExcluded: 2 });
  });

  it('일부만 미확인인 매장은 빠진 수에 넣지 않는다', () => {
    expect(filterByModes([store('일부', 'UNKNOWN', 'RESERVATION')], ['WALK_IN']).unknownExcluded).toBe(0);
  });
});

describe('availableModes', () => {
  it('정해진 순서로, 중복과 UNKNOWN 없이', () => {
    expect(availableModes([delivery, unknown1, reserve, mixed])).toEqual(['WALK_IN', 'RESERVATION', 'DELIVERY_ONLY']);
    expect(availableModes([delivery, walkIn])).toEqual(['WALK_IN', 'DELIVERY_ONLY']);
  });

  it('모두 미확인이면 빈 배열', () => {
    expect(availableModes([unknown1, unknown2])).toEqual([]);
  });
});
