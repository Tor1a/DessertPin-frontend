export type SearchInput = { kind: 'empty' } | { kind: 'too-long' | 'ok'; q: string };

const MAX_LENGTH = 100;

// 2~30자 조건은 Spring이 정규화한 뒤 판단한다. 여기서는 지나치게 긴 입력만 막는다.
export function parseSearchInput(raw: string | string[] | undefined): SearchInput {
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? '';
  if (!q) {
    return { kind: 'empty' };
  }
  return { kind: q.length > MAX_LENGTH ? 'too-long' : 'ok', q };
}
