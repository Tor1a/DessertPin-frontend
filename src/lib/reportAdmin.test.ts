import { describe, expect, it } from 'vitest';
import { changeFieldLabel, groupTitle, reportKindLabel, reportersLine, safeLink, selectableStores } from './reportAdmin';
import type { AdminStore, ReportGroup } from './types';

const group: ReportGroup = {
  key: 'NEW_STORE:1:새가게:2',
  kind: 'NEW_STORE',
  menuId: 1,
  menuName: '버터떡',
  storeId: null,
  storeName: '새 가게',
  areaId: 2,
  areaName: '성수',
  reporters: 2,
  count: 3,
  firstAt: '2026-12-27T00:00:00Z',
  lastAt: '2026-12-28T00:00:00Z',
  status: 'PENDING',
  decidedAt: null,
  decisionReason: null,
  linkedStoreId: null,
  items: [],
};

describe('reportKindLabel', () => {
  it('종류를 한글로 바꾼다', () => {
    expect(reportKindLabel('NEW_STORE')).toBe('신규 판매처');
    expect(reportKindLabel('ENDED')).toBe('판매 종료');
    expect(reportKindLabel('CHANGE')).toBe('정보 수정');
  });
});

describe('changeFieldLabel', () => {
  it('정보 수정 항목을 한글로 바꾼다', () => {
    expect((['PRICE', 'DAYS', 'RESERVATION', 'OTHER'] as const).map(changeFieldLabel)).toEqual([
      '가격',
      '판매 요일',
      '예약 방식',
      '기타',
    ]);
  });
});

describe('groupTitle', () => {
  it('등록된 매장이면 매장 이름만 쓴다', () => {
    expect(groupTitle({ ...group, storeId: 'aaaa', storeName: '핀 베이커리' })).toBe('핀 베이커리');
  });

  it('매장이 없으면 새 매장과 상권을 알린다', () => {
    expect(groupTitle(group)).toBe('새 매장: 새 가게 (성수)');
  });

  it('상권이 없으면 괄호를 붙이지 않는다', () => {
    expect(groupTitle({ ...group, areaId: null, areaName: null })).toBe('새 매장: 새 가게');
  });
});

describe('reportersLine', () => {
  it('제보자 수와 건수를 보여 준다', () => {
    expect(reportersLine(group)).toBe('제보자 2명 · 3건');
  });
});

describe('safeLink', () => {
  it('http와 https 주소는 대소문자와 상관없이 그대로 돌려준다', () => {
    expect(safeLink('http://example.com/a')).toBe('http://example.com/a');
    expect(safeLink('HTTPS://Example.com/a')).toBe('HTTPS://Example.com/a');
  });

  it('그 밖의 주소는 링크로 만들지 않는다', () => {
    expect(safeLink('javascript:alert(1)')).toBeNull();
    expect(safeLink('JavaScript:alert(1)//https://example.com')).toBeNull();
    expect(safeLink('data:text/html,x')).toBeNull();
    expect(safeLink('//example.com')).toBeNull();
    expect(safeLink('example.com')).toBeNull();
    expect(safeLink(' https://example.com')).toBeNull();
    expect(safeLink(null)).toBeNull();
  });
});

describe('selectableStores', () => {
  const store = { id: 'a', storeType: 'INDEPENDENT', status: 'ACTIVE', areaIds: [2] } as AdminStore;
  const stores: AdminStore[] = [
    store,
    { ...store, id: 'chain', storeType: 'CHAIN' },
    { ...store, id: 'convenience', storeType: 'CONVENIENCE' },
    { ...store, id: 'unknown', storeType: 'UNKNOWN' },
    { ...store, id: 'paused', status: 'TEMP_CLOSED' },
    { ...store, id: 'closed', status: 'CLOSED' },
    { ...store, id: 'other', areaIds: [3] },
  ];

  it('상권의 영업 중인 개인 매장과 체인 지점만 남긴다', () => {
    expect(selectableStores(stores, 2).map((s) => s.id)).toEqual(['a', 'chain']);
  });

  it('상권이 없으면 상권은 거르지 않는다', () => {
    expect(selectableStores(stores, null).map((s) => s.id)).toEqual(['a', 'chain', 'other']);
  });
});
