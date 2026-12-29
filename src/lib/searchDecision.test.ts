import { describe, expect, it } from 'vitest';
import { decisionLabel, evidenceTargets, keepOpen, searchOriginLine } from './searchDecision';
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

describe('searchOriginLine', () => {
  it('검색어·횟수·처리일·처리 종류', () => {
    expect(
      searchOriginLine({ query: '두쫀쿠', action: 'ALIASED', decidedAt: '2026-12-27T15:30:00Z', searchesAtDecision: 7 }),
    ).toBe("검색어 '두쫀쿠' 7회 · 12월 28일 별칭 연결");
  });
});

describe('keepOpen', () => {
  const open = { query: '두쫀쿠', mode: 'REGISTERED' };

  it('그 검색어 줄이 남아 있으면 폼을 유지한다', () => {
    expect(keepOpen(open, [{ query: '소금빵' }, { query: '두쫀쿠' }])).toBe(open);
  });
  it('그 검색어 줄이 없어지면 닫는다', () => {
    expect(keepOpen(open, [{ query: '소금빵' }])).toBeNull();
  });
  it('열린 폼이 없으면 null', () => {
    expect(keepOpen(null, [{ query: '소금빵' }])).toBeNull();
  });
});
