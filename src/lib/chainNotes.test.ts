import { describe, expect, it } from 'vitest';
import { chainNoteLine, validateChainForm, type ChainForm } from './chainNotes';
import type { ChainNote } from './types';

const note = (over: Partial<ChainNote> = {}): ChainNote => ({
  brandName: 'CU',
  productName: '두바이 쫀득 쿠키',
  matchType: 'SAME',
  checkedOn: '2026-12-20',
  sourceUrl: 'https://example.com/news',
  ...over,
});

const form = (over: Partial<ChainForm> = {}): ChainForm => ({
  brandName: 'CU',
  productName: '두바이 쫀득 쿠키',
  matchType: 'SAME',
  checkedOn: '2026-12-20',
  sourceUrl: 'https://example.com/news',
  ...over,
});

describe('chainNoteLine', () => {
  it('제품명이 있으면 제품명과 동일·유사를 함께 적는다', () => {
    expect(chainNoteLine(note())).toBe("CU '두바이 쫀득 쿠키' · 동일 제품 · 12월 20일 확인");
    expect(chainNoteLine(note({ matchType: 'SIMILAR' }))).toBe("CU '두바이 쫀득 쿠키' · 유사 제품 · 12월 20일 확인");
  });

  it('제품명이 없으면 브랜드만 적는다', () => {
    expect(chainNoteLine(note({ productName: null, matchType: 'SIMILAR' }))).toBe('CU에서도 판매 · 12월 20일 확인');
  });
});

describe('validateChainForm', () => {
  it('올바른 입력은 통과한다', () => {
    expect(validateChainForm(form())).toBeNull();
    expect(
      validateChainForm(
        form({ brandName: ` ${'가'.repeat(40)} `, productName: '나'.repeat(60), sourceUrl: 'http://example.com' }),
      ),
    ).toBeNull();
  });

  it('브랜드는 1~40자다', () => {
    const message = '브랜드는 1~40자로 적어 주세요';
    expect(validateChainForm(form({ brandName: '  ' }))).toBe(message);
    expect(validateChainForm(form({ brandName: '가'.repeat(41) }))).toBe(message);
  });

  it('제품명은 1~60자다', () => {
    const message = '제품명은 1~60자로 적어 주세요';
    expect(validateChainForm(form({ productName: '' }))).toBe(message);
    expect(validateChainForm(form({ productName: '가'.repeat(61) }))).toBe(message);
  });

  it('확인일은 필수다', () => {
    expect(validateChainForm(form({ checkedOn: '' }))).toBe('확인일을 선택해 주세요');
  });

  it('출처는 http(s) 주소여야 한다', () => {
    const message = '출처는 http:// 또는 https://로 시작하는 주소를 적어 주세요';
    for (const sourceUrl of ['', 'example.com', 'javascript:alert(1)', 'ftp://example.com', 'https://a b']) {
      expect(validateChainForm(form({ sourceUrl }))).toBe(message);
    }
  });
});
