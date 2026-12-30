import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, countToShow } from './pagedList';

describe('countToShow', () => {
  it('한 번에 20곳씩 보여 준다', () => {
    expect(PAGE_SIZE).toBe(20);
  });

  it('고른 매장이 보이는 범위 밖이면 그 매장이 들어가는 페이지까지 늘린다', () => {
    expect(countToShow(20, 0)).toBe(20);
    expect(countToShow(20, 19)).toBe(20);
    expect(countToShow(20, 20)).toBe(40);
    expect(countToShow(40, 75)).toBe(80);
  });

  it('고른 매장이 없으면 그대로다', () => {
    expect(countToShow(40, -1)).toBe(40);
  });
});
