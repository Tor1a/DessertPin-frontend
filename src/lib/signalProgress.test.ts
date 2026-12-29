import { describe, expect, it } from 'vitest';
import { expiryLines, progressLine, progressStatus } from './signalProgress';
import type { SignalProgress, SignalType, TypeProgress } from './types';

const type = (t: SignalType, over: Partial<TypeProgress> = {}): TypeProgress => ({
  type: t,
  counted: 0,
  required: t === 'SUPPLY' || t === 'OBSERVATION' ? 2 : 1,
  qualified: false,
  earliestExpiry: null,
  ...over,
});

// 서버는 enum 선언 순서로 보낸다.
const progress = (over: Partial<Record<SignalType, Partial<TypeProgress>>> = {}, typesNeeded = 1): SignalProgress => ({
  types: (['SUPPLY', 'EXTERNAL_DEMAND', 'INTERNAL_DEMAND', 'OBSERVATION'] as const).map((t) => type(t, over[t])),
  typesNeeded,
  promotable: typesNeeded === 0,
});

describe('progressLine', () => {
  it('공급·관찰은 곳 수, 수요는 인정 여부를 정해진 순서로 보인다', () => {
    expect(progressLine(progress({ SUPPLY: { counted: 1 }, EXTERNAL_DEMAND: { counted: 1, qualified: true } }))).toBe(
      '공급 1/2곳 · 외부 수요 ✓ · 관찰 0/2곳 · 내부 수요 —',
    );
  });
  it('인정된 공급도 곳 수로 보인다', () => {
    expect(
      progressLine(progress({ SUPPLY: { counted: 3, qualified: true }, INTERNAL_DEMAND: { counted: 2, qualified: true } })),
    ).toBe('공급 3/2곳 · 외부 수요 — · 관찰 0/2곳 · 내부 수요 ✓');
  });
});

describe('progressStatus', () => {
  it('모자란 종류 수', () => {
    expect(progressStatus(progress({}, 2))).toBe('2종 더 필요');
    expect(progressStatus(progress({}, 1))).toBe('1종 더 필요');
  });
  it('승격 가능', () => {
    expect(progressStatus(progress({}, 0))).toBe('승격 가능');
  });
});

describe('expiryLines', () => {
  it('만료가 있는 종류만 한국 날짜로 보인다', () => {
    expect(
      expiryLines(
        progress({
          SUPPLY: { earliestExpiry: '2027-01-04T15:00:00Z' },
          OBSERVATION: { earliestExpiry: '2027-01-02T03:00:00Z' },
          INTERNAL_DEMAND: { earliestExpiry: '2027-01-03T03:00:00Z' },
        }),
      ),
    ).toEqual(['공급 1월 5일 만료', '관찰 1월 2일 만료', '내부 수요 1월 3일 만료']);
  });
  it('인정 중인 신호가 없으면 빈 배열', () => {
    expect(expiryLines(progress())).toEqual([]);
  });
});
