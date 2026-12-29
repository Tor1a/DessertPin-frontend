import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./favorites', () => ({ readFavorites: vi.fn(), toggleMenu: vi.fn() }));
vi.mock('./usage', () => ({ sendUsage: vi.fn() }));

import { toggleMenuAndRecord } from './favoriteToggle';
import { readFavorites, toggleMenu } from './favorites';
import { sendUsage } from './usage';

const cookie = { slug: 'cookie', name: '쿠키' };
const saved = (...menus: (typeof cookie)[]) => vi.mocked(readFavorites).mockReturnValue({ menus, areas: [] });

describe('toggleMenuAndRecord', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(toggleMenu).mockReturnValue(true);
  });

  it.each([
    ['FAVORITE_REMOVE', [cookie]],
    ['FAVORITE_ADD', []],
  ])('%s를 대상 없이 기록한다', (type, menus) => {
    saved(...menus);
    expect(toggleMenuAndRecord(cookie)).toBe(true);
    expect(toggleMenu).toHaveBeenCalledExactlyOnceWith(cookie);
    expect(sendUsage).toHaveBeenCalledExactlyOnceWith({ type });
  });

  it('가득 차서 저장하지 못하면 기록하지 않는다', () => {
    saved();
    vi.mocked(toggleMenu).mockReturnValue(false);
    expect(toggleMenuAndRecord(cookie)).toBe(false);
    expect(sendUsage).not.toHaveBeenCalled();
  });
});
