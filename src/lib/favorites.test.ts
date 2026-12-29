import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FAV_AREAS_KEY, FAV_MENUS_KEY, MAX_FAV_AREAS, MAX_FAV_MENUS, migrateMyArea, parseFavs, pruneFavs, toggleFav } from './favorites';
import { MY_AREA_KEY } from './myArea';

const fav = (slug: string, name = slug) => ({ slug, name });
const many = (n: number) => Array.from({ length: n }, (_, i) => fav(`s${i}`));

describe('저장 키와 개수', () => {
  it('정해져 있다', () => {
    expect([FAV_MENUS_KEY, MAX_FAV_MENUS, FAV_AREAS_KEY, MAX_FAV_AREAS]).toEqual([
      'dessertpin.favMenus', 20, 'dessertpin.favAreas', 5,
    ]);
  });
});

describe('parseFavsDropsBrokenAndDuplicates', () => {
  it.each([null, '{', 'null', '{"slug":"a","name":"a"}', '"a"'])('%s이면 빈 목록', (raw) => {
    expect(parseFavs(raw, 20)).toEqual([]);
  });

  it('깨진 항목과 같은 slug를 버리고 slug·name만 남긴다', () => {
    const raw = JSON.stringify([null, 1, { slug: 'a' }, { slug: '', name: 'x' }, { slug: 'b', name: 'B', extra: 1 }, fav('b', '다시'), fav('c')]);
    expect(parseFavs(raw, 20)).toEqual([fav('b', 'B'), fav('c')]);
  });

  it('max를 넘으면 앞에서부터 자른다', () => {
    expect(parseFavs(JSON.stringify(many(7)), 5)).toEqual(many(5));
  });
});

describe('toggleFav', () => {
  it('toggleAddsAndRemoves', () => {
    const added = toggleFav([fav('a')], fav('b'), 20);
    expect(added).toEqual({ list: [fav('a'), fav('b')], full: false });
    expect(toggleFav(added.list, fav('a', '옛 이름'), 20)).toEqual({ list: [fav('b')], full: false });
  });

  it.each([MAX_FAV_MENUS, MAX_FAV_AREAS])('toggleRefusesOverMax (%i)', (max) => {
    expect(toggleFav(many(max - 1), fav('new'), max).full).toBe(false);
    expect(toggleFav(many(max), fav('new'), max)).toEqual({ list: many(max), full: true });
    // 가득 차도 빼는 것은 된다
    expect(toggleFav(many(max), fav('s0'), max)).toEqual({ list: many(max).slice(1), full: false });
  });
});

describe('migrateMovesMyAreaOnce', () => {
  const old = JSON.stringify(fav('seongsu', '성수'));

  it('옛 값만 있으면 옮길 목록을 돌려준다', () => {
    expect(migrateMyArea(old, null)).toEqual([fav('seongsu', '성수')]);
  });

  it('관심 상권 저장값이 이미 있으면 null', () => {
    expect(migrateMyArea(old, '[]')).toBeNull();
  });

  it.each([null, '{', 'null', '{"slug":"a"}'])('옛 값이 %s이면 null', (raw) => {
    expect(migrateMyArea(raw, null)).toBeNull();
  });
});

describe('pruneFavs', () => {
  it('pruneUpdatesNamesAndDropsMissing', () => {
    expect(pruneFavs([fav('a', '옛'), fav('gone'), fav('b')], [fav('b'), fav('a', '새')])).toEqual([fav('a', '새'), fav('b')]);
  });

  // 응답을 못 받았을 때 지우지 않는 것은 호출부 몫이다. 받은 응답의 빈 목록은 모두 내려갔다는 뜻이다.
  it('emptyValidRemovesAll', () => {
    expect(pruneFavs([fav('a'), fav('b')], [])).toEqual([]);
  });
});

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

const denied = () => {
  throw new Error('SecurityError');
};

describe('관심 목록 저장', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  async function load(storage: unknown) {
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('window', new EventTarget());
    return import('./favorites');
  }

  it('구독할 때 옛 내 동네를 한 번 옮기고 옛 키를 지운다', async () => {
    const storage = memoryStorage({ [MY_AREA_KEY]: JSON.stringify(fav('seongsu', '성수')) });
    const m = await load(storage);
    const fn = vi.fn();
    m.areasStore.subscribe(fn)();
    expect(storage.values.get(FAV_AREAS_KEY)).toBe(JSON.stringify([fav('seongsu', '성수')]));
    expect(storage.values.has(MY_AREA_KEY)).toBe(false);
    expect(fn).toHaveBeenCalledOnce();
  });

  it('추가·빼기·기본 지정, 가득 차면 false', async () => {
    const storage = memoryStorage();
    const m = await load(storage);
    const areas = () => m.parseFavs(m.areasStore.read(), 5).map((a) => a.slug);
    for (const a of many(5)) expect(m.addArea(a)).toBe(true);
    expect(m.addArea(fav('new'))).toBe(false);
    expect(m.addArea(fav('s0'))).toBe(true);
    m.makeDefault('s2');
    m.makeDefault('없음');
    m.removeArea('s4');
    expect(areas()).toEqual(['s2', 's0', 's1', 's3']);
    expect(m.toggleMenu(fav('m'))).toBe(true);
    expect(storage.values.get(FAV_MENUS_KEY)).toBe(JSON.stringify([fav('m')]));
    for (const x of many(19)) m.toggleMenu(x);
    expect(m.toggleMenu(fav('new'))).toBe(false);
  });

  it('prune은 응답에 없는 것만 지우고 바뀐 게 없으면 쓰지 않는다', async () => {
    const storage = memoryStorage({ [FAV_MENUS_KEY]: JSON.stringify([fav('a'), fav('b')]) });
    const m = await load(storage);
    const fn = vi.fn();
    m.menusStore.subscribe(fn);
    m.prune({ menus: [fav('a'), fav('b')], areas: [] });
    expect(fn).not.toHaveBeenCalled();
    m.prune({ menus: [fav('b', 'B')], areas: [] });
    expect(storage.values.get(FAV_MENUS_KEY)).toBe(JSON.stringify([fav('b', 'B')]));
  });

  it('응답의 빈 목록은 저장 목록을 비운다', async () => {
    const storage = memoryStorage({ [FAV_MENUS_KEY]: JSON.stringify([fav('a')]), [FAV_AREAS_KEY]: JSON.stringify([fav('s')]) });
    const m = await load(storage);
    m.prune({ menus: [], areas: [] });
    expect([storage.values.get(FAV_MENUS_KEY), storage.values.get(FAV_AREAS_KEY)]).toEqual(['[]', '[]']);
  });

  it('pruneAreas는 관심 메뉴를 건드리지 않는다', async () => {
    const storage = memoryStorage({ [FAV_MENUS_KEY]: JSON.stringify([fav('a')]), [FAV_AREAS_KEY]: JSON.stringify([fav('s'), fav('gone')]) });
    const m = await load(storage);
    m.pruneAreas([fav('s', '새')]);
    expect(storage.values.get(FAV_AREAS_KEY)).toBe(JSON.stringify([fav('s', '새')]));
    expect(storage.values.get(FAV_MENUS_KEY)).toBe(JSON.stringify([fav('a')]));
  });

  it('이미 옮긴 뒤 옛 탭이 다시 쓴 내 동네는 지우고 목록은 그대로 둔다', async () => {
    const saved = JSON.stringify([fav('a')]);
    const storage = memoryStorage({ [FAV_AREAS_KEY]: saved, [MY_AREA_KEY]: JSON.stringify(fav('seongsu')) });
    const m = await load(storage);
    m.areasStore.subscribe(() => {});
    expect(storage.values.has(MY_AREA_KEY)).toBe(false);
    expect(storage.values.get(FAV_AREAS_KEY)).toBe(saved);
  });

  it('storageThrowsFallsBackToMemory', async () => {
    const m = await load({ getItem: denied, setItem: denied, removeItem: denied });
    const fn = vi.fn();
    m.menusStore.subscribe(fn);
    expect(m.toggleMenu(fav('a'))).toBe(true);
    expect(m.addArea(fav('seongsu'))).toBe(true);
    expect(m.parseFavs(m.menusStore.read(), 20)).toEqual([fav('a')]);
    expect(m.parseFavs(m.areasStore.read(), 5)).toEqual([fav('seongsu')]);
    expect(fn).toHaveBeenCalled();
  });

  it('새 값을 저장하지 못하면 옛 내 동네를 지우지 않는다', async () => {
    const storage = { ...memoryStorage({ [MY_AREA_KEY]: JSON.stringify(fav('seongsu')) }), setItem: denied };
    const m = await load(storage);
    m.areasStore.subscribe(() => {});
    // 메모리에만 남은 상태에서 다시 구독해도 옛 값을 지우지 않는다
    m.areasStore.subscribe(() => {});
    expect(m.parseFavs(m.areasStore.read(), 5)).toEqual([fav('seongsu')]);
    expect(storage.values.has(MY_AREA_KEY)).toBe(true);
  });

  it('다른 탭의 변경을 알린다', async () => {
    const m = await load(memoryStorage());
    const fn = vi.fn();
    const off = m.menusStore.subscribe(fn);
    const emit = (key: string | null) => window.dispatchEvent(Object.assign(new Event('storage'), { key }));
    emit('other');
    expect(fn).not.toHaveBeenCalled();
    emit(FAV_MENUS_KEY);
    emit(null);
    expect(fn).toHaveBeenCalledTimes(2);
    off();
    emit(FAV_MENUS_KEY);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
