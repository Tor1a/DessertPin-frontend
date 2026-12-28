import { describe, expect, it } from 'vitest';
import { MY_AREA_KEY, orderAreaChips, orderArrivals, parseMyArea, shouldDiscardMyArea } from './myArea';
import type { AreaCount, AreaRef } from './types';

const areas: AreaRef[] = [
  { slug: 'seongsu', name: '성수' },
  { slug: 'hongdae', name: '홍대' },
];
const count = (slug: string, name: string): AreaCount => ({ slug, name, storeCount: 2, latestFirstSeenOn: null });

describe('MY_AREA_KEY', () => {
  it('저장 키가 정해져 있다', () => {
    expect(MY_AREA_KEY).toBe('dessertpin.myArea');
  });
});

describe('parseMyArea', () => {
  it.each([
    ['저장값 없음', null],
    ['깨진 JSON', '{'],
    ['slug가 문자열이 아님', '{"slug":1}'],
    ['name이 없음', '{"slug":"seongsu"}'],
    ['JSON null', 'null'],
    ['배열', '["seongsu"]'],
    ['목록에 없는 slug', '{"slug":"gone","name":"사라진 곳"}'],
  ])('%s이면 null', (_, raw) => {
    expect(parseMyArea(raw, areas)).toBeNull();
  });

  it('유효하면 목록의 현재 이름으로 돌려준다', () => {
    expect(parseMyArea('{"slug":"seongsu","name":"옛 이름"}', areas)).toEqual({ slug: 'seongsu', name: '성수' });
  });
});

describe('shouldDiscardMyArea', () => {
  it('저장값이 무효면 지운다', () => {
    expect(shouldDiscardMyArea('{', areas)).toBe(true);
    expect(shouldDiscardMyArea('{"slug":"gone","name":"사라진 곳"}', areas)).toBe(true);
  });

  it('저장값이 없거나 유효하면 지우지 않는다', () => {
    expect(shouldDiscardMyArea(null, areas)).toBe(false);
    expect(shouldDiscardMyArea('{"slug":"hongdae","name":"홍대"}', areas)).toBe(false);
  });

  it('상권 목록이 비어 있으면 판단할 수 없어 지우지 않는다', () => {
    expect(shouldDiscardMyArea('{"slug":"hongdae","name":"홍대"}', [])).toBe(false);
  });
});

describe('orderArrivals', () => {
  const list = [{ areaSlug: 'a' }, { areaSlug: 'b' }, { areaSlug: 'c' }];
  const order = (slug: string | null) => orderArrivals(list, slug).map((x) => [x.item.areaSlug, x.mine]);

  it('내 동네를 맨 앞에 두고 나머지 순서는 유지한다', () => {
    expect(order('b')).toEqual([['b', true], ['a', false], ['c', false]]);
  });

  it('내 동네가 목록에 없거나 미설정이면 원래 순서다', () => {
    const unchanged = [['a', false], ['b', false], ['c', false]];
    expect(order('z')).toEqual(unchanged);
    expect(order(null)).toEqual(unchanged);
  });
});

describe('orderAreaChips', () => {
  const list = [count('seongsu', '성수'), count('hongdae', '홍대')];

  it('내 동네 칩을 맨 앞으로 옮긴다', () => {
    expect(orderAreaChips(list, { slug: 'hongdae', name: '홍대' })).toEqual([
      { area: list[1], mine: true },
      { area: list[0], mine: false },
    ]);
  });

  it('판매처 없는 내 동네는 0곳 칩을 맨 앞에 더한다', () => {
    expect(orderAreaChips(list, { slug: 'yeonnam', name: '연남' })).toEqual([
      { area: { slug: 'yeonnam', name: '연남', storeCount: 0, latestFirstSeenOn: null }, mine: true },
      { area: list[0], mine: false },
      { area: list[1], mine: false },
    ]);
  });

  it('미설정이면 그대로다', () => {
    expect(orderAreaChips(list, null)).toEqual([
      { area: list[0], mine: false },
      { area: list[1], mine: false },
    ]);
  });
});
