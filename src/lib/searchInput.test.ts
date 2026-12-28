import { describe, expect, it } from 'vitest';
import { parseSearchInput } from './searchInput';

describe('parseSearchInput', () => {
  it.each([undefined, '', '   ', []])('검색어가 없으면 empty (%j)', (raw) => {
    expect(parseSearchInput(raw)).toEqual({ kind: 'empty' });
  });

  it('앞뒤 공백을 뺀다', () => {
    expect(parseSearchInput('  머랭롤 ')).toEqual({ kind: 'ok', q: '머랭롤' });
  });

  it('여러 개면 첫 값만 쓴다', () => {
    expect(parseSearchInput(['머랭롤', '두쫀쿠'])).toEqual({ kind: 'ok', q: '머랭롤' });
    expect(parseSearchInput(['', '두쫀쿠'])).toEqual({ kind: 'empty' });
  });

  it('공백을 뺀 길이가 100자를 넘으면 too-long', () => {
    const max = '가'.repeat(100);
    expect(parseSearchInput(` ${max} `)).toEqual({ kind: 'ok', q: max });
    expect(parseSearchInput(`${max}가`)).toEqual({ kind: 'too-long', q: `${max}가` });
  });
});
