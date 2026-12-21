import { describe, expect, it } from 'vitest';
import { refreshNotice, riseLabel, weekRows } from './trend';

describe('riseLabel', () => {
  it('급상승이면 배수를 보여 준다', () => {
    expect(riseLabel({ recentAvg: 30, baselineAvg: 8.77, riseRatio: 3.42, rising: true })).toBe('급상승 (3.4배)');
  });
  it('급상승인데 배수가 없으면 직전 4주 검색 없음', () => {
    expect(riseLabel({ recentAvg: 5, baselineAvg: 0, riseRatio: null, rising: true })).toBe(
      '급상승 (직전 4주 검색 없음)',
    );
  });
  it('급상승이 아니면 변화 없음과 배수', () => {
    expect(riseLabel({ recentAvg: 12.6, baselineAvg: 10, riseRatio: 1.26, rising: false })).toBe('변화 없음 (1.2배)');
  });
  it('2.0 임계값 아래는 올림하지 않고 버린다', () => {
    expect(riseLabel({ recentAvg: 19.6, baselineAvg: 10, riseRatio: 1.96, rising: false })).toBe('변화 없음 (1.9배)');
    expect(riseLabel({ recentAvg: 20, baselineAvg: 10, riseRatio: 2.0, rising: true })).toBe('급상승 (2.0배)');
  });
  it('둘 다 0이면 검색 없음', () => {
    expect(riseLabel({ recentAvg: 0, baselineAvg: 0, riseRatio: null, rising: false })).toBe('검색 없음');
  });
});

describe('weekRows', () => {
  it('주 시작일과 소수 한 자리 평균을 만든다', () => {
    const rows = weekRows({ startDate: '2026-10-26', weeklyAverages: [1, 2.25, 3.14159, 0, 10, 5.5, 6, 7.04] });
    expect(rows.map((r) => r.weekStart)).toEqual([
      '2026-10-26',
      '2026-11-02',
      '2026-11-09',
      '2026-11-16',
      '2026-11-23',
      '2026-11-30',
      '2026-12-07',
      '2026-12-14',
    ]);
    expect(rows.map((r) => r.average)).toEqual(['1.0', '2.3', '3.1', '0.0', '10.0', '5.5', '6.0', '7.0']);
  });
});

describe('refreshNotice', () => {
  it('급상승이고 기록됨', () => {
    expect(refreshNotice({ rising: true, signalRecorded: true })).toBe(
      '급상승으로 판정해 외부 수요 신호를 기록했습니다.',
    );
  });
  it('급상승이지만 기록 안 됨', () => {
    expect(refreshNotice({ rising: true, signalRecorded: false })).toBe(
      '급상승이지만 최근 28일 안에 이미 기록한 신호가 있어 새로 기록하지 않았습니다.',
    );
  });
  it('급상승 아님', () => {
    expect(refreshNotice({ rising: false, signalRecorded: false })).toBe('급상승이 아니어서 신호를 기록하지 않았습니다.');
  });
});
