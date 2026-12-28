import { describe, expect, it } from 'vitest';
import { decisionLabel, evidenceTargets } from './searchDecision';
import type { CandidateMatch } from './types';

describe('decisionLabel', () => {
  it('처리 종류별 한글 이름', () => {
    expect(decisionLabel('REGISTERED')).toBe('후보 등록');
    expect(decisionLabel('ALIASED')).toBe('별칭 연결');
    expect(decisionLabel('EVIDENCE')).toBe('근거 추가');
    expect(decisionLabel('DISMISSED')).toBe('무시');
  });
});

describe('evidenceTargets', () => {
  const menu: CandidateMatch = { kind: 'MENU', id: 1, name: '두바이쿠키' };
  const word: CandidateMatch = { kind: 'DISCOVERY', id: 1, name: '두바이' };

  it('MENU 후보만 남긴다', () => {
    expect(evidenceTargets([word, menu])).toEqual([menu]);
  });
  it('MENU 후보가 없으면 빈 배열', () => {
    expect(evidenceTargets([word])).toEqual([]);
    expect(evidenceTargets([])).toEqual([]);
  });
});
