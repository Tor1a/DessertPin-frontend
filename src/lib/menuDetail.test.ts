import { describe, expect, it } from 'vitest';
import { isDeletable, isExcluded, parseSignalForm, promotionHint, standingLabel, trendingLimitWarning } from './menuDetail';
import type { AdminMenuDetail, SignalStanding } from './types';

const TODAY = '2026-12-21';
const base = {
  signalType: 'EXTERNAL_DEMAND' as const,
  sourceKey: '',
  evidenceUrl: '',
  note: '',
  observedOn: '2026-12-20',
};

const detail = (over: Partial<AdminMenuDetail>): AdminMenuDetail => ({
  id: 1,
  slug: 'a',
  name: 'A',
  status: 'CANDIDATE',
  detectedAt: null,
  trendingAt: null,
  firstSignalAt: null,
  terms: [],
  signals: [],
  qualifiedSignalTypes: [],
  promotable: false,
  trend: null,
  description: null,
  ingredients: [],
  textures: [],
  photo: null,
  statusReason: null,
  chainNotes: [],
  progress: null,
  origins: { searches: [], discoveries: [] },
  ...over,
});

describe('parseSignalForm', () => {
  it('공급과 직접 관찰은 출처가 필요하다', () => {
    expect(parseSignalForm({ ...base, signalType: 'SUPPLY' }, TODAY)).toEqual({
      ok: false,
      message: '공급과 직접 관찰 신호는 출처를 적어야 합니다',
    });
    expect(parseSignalForm({ ...base, signalType: 'OBSERVATION', sourceKey: '   ' }, TODAY).ok).toBe(false);
  });
  it('빈 선택 항목은 넣지 않는다', () => {
    expect(parseSignalForm(base, TODAY)).toEqual({
      ok: true,
      value: { signalType: 'EXTERNAL_DEMAND', observedAt: '2026-12-20T12:00:00+09:00' },
    });
  });
  it('입력한 항목은 다듬어 담는다', () => {
    const r = parseSignalForm(
      { ...base, signalType: 'SUPPLY', sourceKey: ' Cafe_A ', evidenceUrl: ' https://a.com/p ', note: ' 메모 ' },
      TODAY,
    );
    expect(r).toEqual({
      ok: true,
      value: {
        signalType: 'SUPPLY',
        sourceKey: 'Cafe_A',
        evidenceUrl: 'https://a.com/p',
        note: '메모',
        observedAt: '2026-12-20T12:00:00+09:00',
      },
    });
  });
  it('날짜가 비면 거절한다', () => {
    expect(parseSignalForm({ ...base, observedOn: '' }, TODAY)).toEqual({ ok: false, message: '처음 올라온 날짜를 고르세요' });
  });
  it('미래 날짜는 거절한다', () => {
    expect(parseSignalForm({ ...base, observedOn: '2026-12-22' }, TODAY)).toEqual({
      ok: false,
      message: '처음 올라온 날짜는 오늘 이후일 수 없습니다',
    });
  });
  it('오늘이면 자정으로 보낸다', () => {
    const r = parseSignalForm({ ...base, observedOn: TODAY }, TODAY);
    expect(r).toEqual({ ok: true, value: { signalType: 'EXTERNAL_DEMAND', observedAt: '2026-12-21T00:00:00+09:00' } });
  });
  it('링크는 http(s)만 허용한다', () => {
    expect(parseSignalForm({ ...base, evidenceUrl: 'ftp://a' }, TODAY)).toEqual({
      ok: false,
      message: '링크는 http:// 또는 https://로 시작해야 합니다',
    });
  });
  it('메모는 500자까지', () => {
    expect(parseSignalForm({ ...base, note: 'x'.repeat(501) }, TODAY)).toEqual({
      ok: false,
      message: '메모는 500자 이하여야 합니다',
    });
    expect(parseSignalForm({ ...base, note: 'x'.repeat(500) }, TODAY).ok).toBe(true);
  });
});

describe('promotionHint', () => {
  it('신호가 없으면 안내한다', () => {
    expect(promotionHint(detail({}))).toBe(
      '서로 다른 종류의 신호가 2종 이상 모이면 유행으로 올릴 수 있습니다. (만료·중복 제외) 현재 인정된 신호: 없음',
    );
  });
  it('인정된 신호 종류를 보여준다', () => {
    expect(promotionHint(detail({ qualifiedSignalTypes: ['EXTERNAL_DEMAND'] }))).toBe(
      '서로 다른 종류의 신호가 2종 이상 모이면 유행으로 올릴 수 있습니다. (만료·중복 제외) 현재 인정된 신호: 외부 수요(검색 추이)',
    );
  });
  it('조건을 채우면 알린다', () => {
    expect(promotionHint(detail({ promotable: true, qualifiedSignalTypes: ['SUPPLY', 'EXTERNAL_DEMAND'] }))).toBe(
      '신호 조건을 채웠습니다. 유행으로 올릴 수 있습니다.',
    );
  });
  it('후보가 아니면 비운다', () => {
    expect(promotionHint(detail({ status: 'TRENDING' }))).toBe('');
  });
});

describe('standingLabel', () => {
  const label = (standing: SignalStanding, expiresAt: string | null, duplicateOfId: number | null = null) =>
    standingLabel({ standing, expiresAt, duplicateOfId });

  it('인정은 만료되는 한국 날짜까지로 보여준다', () => {
    expect(label('COUNTED', '2027-02-25T14:59:59Z')).toBe('인정 · 2027-02-25까지');
    expect(label('COUNTED', '2027-02-25T15:00:00Z')).toBe('인정 · 2027-02-26까지');
  });
  it('만료는 만료된 한국 날짜를 보여준다', () => {
    expect(label('EXPIRED', '2026-11-29T15:00:00Z')).toBe('만료 · 2026-11-30');
  });
  it('중복은 원본 번호를 보여준다', () => {
    expect(label('DUPLICATE', null, 12)).toBe('중복 · #12와 같은 근거');
  });
  it('원본 번호가 없으면 중복만 보여준다', () => {
    expect(label('DUPLICATE', null)).toBe('중복');
  });
});

describe('isExcluded', () => {
  it('인정이 아니면 판정에서 빠진다', () => {
    expect(isExcluded({ standing: 'COUNTED' })).toBe(false);
    expect(isExcluded({ standing: 'EXPIRED' })).toBe(true);
    expect(isExcluded({ standing: 'DUPLICATE' })).toBe(true);
  });
});

describe('trendingLimitWarning', () => {
  it('5개부터 경고한다', () => {
    expect(trendingLimitWarning(4)).toBeNull();
    expect(trendingLimitWarning(5)).toBe('유행 중인 메뉴가 5개입니다. 동시에 3~5개로 유지하는 것을 권합니다.');
  });
});

describe('isDeletable', () => {
  it('후보만 지울 수 있다', () => {
    expect(isDeletable('CANDIDATE')).toBe(true);
    expect(isDeletable('ARCHIVED')).toBe(false);
    expect(isDeletable('TRENDING')).toBe(false);
  });
});
