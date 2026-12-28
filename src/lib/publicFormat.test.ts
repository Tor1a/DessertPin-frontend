import { describe, expect, it } from 'vitest';
import {
  PURCHASE_MODE_LABELS,
  STATUS_LABELS,
  areaMenuRobots,
  directionsUrl,
  distanceLabel,
  firstSeenLabel,
  instagramUrl,
  nearestStoreText,
  kstDay,
  monthDay,
  offeringConditions,
  priceLabel,
  verifiedLabel,
  emptyStoresText,
} from './publicFormat';
import type { PublicOffering } from './types';

const offering = (over: Partial<PublicOffering>): PublicOffering => ({
  displayName: null,
  price: null,
  purchaseMode: 'UNKNOWN',
  saleNote: null,
  sourceUrl: null,
  ...over,
});

describe('라벨', () => {
  it('메뉴 상태와 구매 방식 라벨', () => {
    expect(STATUS_LABELS).toEqual({
      TRENDING: '유행 중',
      STEADY: '꾸준히 판매 중',
      FADING: '줄어드는 중',
      ARCHIVED: '현재 확인된 판매처 없음',
    });
    expect(PURCHASE_MODE_LABELS).toEqual({
      WALK_IN: '방문 구매',
      RESERVATION: '예약 필수',
      DELIVERY_ONLY: '배달 전용',
      UNKNOWN: null,
    });
  });
});

describe('날짜', () => {
  it('kstDay는 한국 날짜다', () => {
    expect(kstDay('2026-12-19T14:59:59Z')).toBe('2026-12-19');
    expect(kstDay('2026-12-19T15:00:00Z')).toBe('2026-12-20');
  });

  it.each([
    ['2026-12-21T15:30:00Z', '2026-12-21T16:00:00Z', '오늘 확인'],
    ['2026-12-21T14:59:00Z', '2026-12-21T15:01:00Z', '1일 전 확인'],
    ['2026-12-19T03:00:00Z', '2026-12-22T03:00:00Z', '3일 전 확인'],
    ['2026-12-22T03:00:00Z', '2026-12-21T03:00:00Z', '오늘 확인'],
  ])('verifiedLabel(%s, %s) = %s', (verified, now, expected) => {
    expect(verifiedLabel(verified, now)).toBe(expected);
  });

  it('firstSeenLabel', () => {
    expect(firstSeenLabel('2026-12-10', '2026-12-22T03:00:00Z')).toBe('12일 전 최초 확인');
    expect(firstSeenLabel('2026-12-22', '2026-12-21T15:00:00Z')).toBe('오늘 최초 확인');
  });

  it('monthDay는 시각과 날짜를 모두 받는다', () => {
    expect(monthDay('2026-12-19T16:30:00Z')).toBe('12월 20일');
    expect(monthDay('2026-12-18')).toBe('12월 18일');
    expect(monthDay('2027-01-05')).toBe('1월 5일');
  });
});

describe('판매 정보', () => {
  it('offeringConditions는 있는 것만 잇는다', () => {
    expect(offeringConditions(offering({ purchaseMode: 'RESERVATION', saleNote: '토요일만 판매' }))).toBe(
      '예약 필수 · 토요일만 판매',
    );
    expect(offeringConditions(offering({ purchaseMode: 'WALK_IN' }))).toBe('방문 구매');
    expect(offeringConditions(offering({ saleNote: '토요일만 판매' }))).toBe('토요일만 판매');
    expect(offeringConditions(offering({}))).toBe('');
  });

  it('priceLabel', () => {
    expect(priceLabel(6500)).toBe('6,500원');
  });

  it('distanceLabel', () => {
    expect(distanceLabel(349.6)).toBe('350m');
    expect(distanceLabel(1000)).toBe('1.0km');
    expect(distanceLabel(1234)).toBe('1.2km');
  });
});

describe('외부 링크', () => {
  it('directionsUrl은 이름을 URL 인코딩한다', () => {
    const name = '<b>달콤"제과</b>';
    const url = directionsUrl(name, 37.5, 126.7);
    expect(url).toBe(`https://map.kakao.com/link/to/${encodeURIComponent(name)},37.5,126.7`);
    expect(url).toContain('/to/%3Cb%3E%EB%8B%AC');
    expect(url).not.toMatch(/[<>"]/);
  });

  it('instagramUrl', () => {
    expect(instagramUrl('sweet.bakery')).toBe('https://www.instagram.com/sweet.bakery/');
  });
});

describe('emptyStoresText', () => {
  it('보관 메뉴는 상태 줄에 같은 문구가 있어 따로 적지 않는다', () => {
    expect(emptyStoresText('ARCHIVED')).toBeNull();
    expect(emptyStoresText('ARCHIVED', '성수')).toBeNull();
  });

  it('상권이 있으면 상권 이름을 넣는다', () => {
    expect(emptyStoresText('TRENDING', '성수')).toBe('아직 성수에서 판매처를 확인하지 못했어요');
  });

  it('상권이 없으면 상권 없이 적는다', () => {
    expect(emptyStoresText('STEADY')).toBe('아직 판매처를 확인하지 못했어요');
  });
});

describe('nearestStoreText', () => {
  it('매장 이름과 상권 이름을 적는다', () => {
    expect(nearestStoreText('TRENDING', { storeName: '달콤제과', areaName: '연남' })).toBe(
      '현재 등록된 판매처 중 가장 가까운 곳: 달콤제과 (연남)',
    );
  });

  it('상권 이름이 없으면 괄호째 뺀다', () => {
    expect(nearestStoreText('STEADY', { storeName: '달콤제과', areaName: null })).toBe(
      '현재 등록된 판매처 중 가장 가까운 곳: 달콤제과',
    );
  });

  it('가까운 매장이 없거나 보관 메뉴면 null', () => {
    expect(nearestStoreText('FADING', null)).toBeNull();
    expect(nearestStoreText('ARCHIVED', { storeName: '달콤제과', areaName: '연남' })).toBeNull();
  });
});

describe('areaMenuRobots', () => {
  it('매장이 3곳 미만이면 색인하지 않고 링크는 따라간다', () => {
    expect(areaMenuRobots(0)).toEqual({ index: false, follow: true });
    expect(areaMenuRobots(2)).toEqual({ index: false, follow: true });
  });

  it('3곳 이상이면 지정하지 않는다', () => {
    expect(areaMenuRobots(3)).toBeUndefined();
  });
});
