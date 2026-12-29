import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VISITOR_KEY, actionEventType, getVisitorId, sendUsage, shouldSend } from './usage';

const SAVED = '11111111-2222-4333-8444-555555555555';
const MADE = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

function memoryStorage(initial?: string) {
  const values = new Map<string, string>(initial === undefined ? [] : [[VISITOR_KEY, initial]]);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

const denied = () => {
  throw new Error('SecurityError');
};

describe('getVisitorId', () => {
  it('저장 키가 정해져 있다', () => {
    expect(VISITOR_KEY).toBe('dessertpin.visitor');
  });

  it('저장값이 UUID 형식이면 그대로 쓴다', () => {
    const makeId = vi.fn(() => MADE);
    expect(getVisitorId(memoryStorage(SAVED), makeId)).toBe(SAVED);
    expect(makeId).not.toHaveBeenCalled();
  });

  it.each([
    ['없으면', undefined],
    ['깨졌으면', 'not-a-uuid'],
  ])('저장값이 %s 새로 만들어 저장한다', (_, initial) => {
    const storage = memoryStorage(initial);
    expect(getVisitorId(storage, () => MADE)).toBe(MADE);
    expect(storage.getItem(VISITOR_KEY)).toBe(MADE);
  });

  it.each([
    ['저장소가 없어도', null],
    ['읽기가 예외를 던져도', { getItem: denied, setItem: denied }],
    ['쓰기가 예외를 던져도', { getItem: () => null, setItem: denied }],
  ])('%s 같은 번호를 계속 돌려준다', (_, storage) => {
    let count = 0;
    const makeId = () => `00000000-0000-4000-8000-${String(++count).padStart(12, '0')}`;
    expect(getVisitorId(storage, makeId)).toBe(getVisitorId(storage, makeId));
  });
});

describe('shouldSend', () => {
  it('자동화 브라우저는 보내지 않는다', () => {
    expect(shouldSend({ webdriver: true })).toBe(false);
    expect(shouldSend({ webdriver: false })).toBe(true);
    expect(shouldSend({})).toBe(true);
  });
});

describe('sendUsage', () => {
  const event = { type: 'ORDER_CLICK', menuSlug: 'dujjonku', areaSlug: 'seongsu', storeId: 's1' } as const;
  const fetchMock = vi.fn();
  const beacon = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
    beacon.mockReset().mockReturnValue(true);
    vi.stubGlobal('window', { localStorage: memoryStorage(SAVED) });
    vi.stubGlobal('navigator', { sendBeacon: beacon });
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sendBeacon으로 방문자 번호를 담은 JSON을 보낸다', async () => {
    sendUsage(event);
    expect(beacon).toHaveBeenCalledTimes(1);
    const [path, blob] = beacon.mock.calls[0] as [string, Blob];
    expect(path).toBe('/api/public/events');
    expect(blob.type).toBe('application/json');
    expect(JSON.parse(await blob.text())).toEqual({ visitorId: SAVED, ...event });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['FAVORITE_ADD', 'FAVORITE_REMOVE'] as const)('favoriteEventHasNoTarget: %s', async (type) => {
    sendUsage({ type });
    const blob = beacon.mock.calls[0][1] as Blob;
    expect(JSON.parse(await blob.text())).toEqual({ visitorId: SAVED, type });
  });

  it.each([
    ['sendBeacon이 false를 돌려주면', { sendBeacon: () => false }],
    ['sendBeacon이 없으면', {}],
  ])('%s fetch keepalive로 보낸다', (_, nav) => {
    vi.stubGlobal('navigator', nav);
    sendUsage(event);
    expect(fetchMock).toHaveBeenCalledWith('/api/public/events', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId: SAVED, ...event }),
    });
  });

  it('fetch가 거부돼도 예외가 나지 않는다', async () => {
    beacon.mockReturnValue(false);
    fetchMock.mockRejectedValue(new Error('offline'));
    expect(() => sendUsage(event)).not.toThrow();
    // 처리되지 않은 거부가 남으면 vitest가 실패시킨다.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).toHaveBeenCalled();
  });

  it('sendBeacon이 예외를 던져도 밖으로 내보내지 않는다', () => {
    beacon.mockImplementation(denied);
    expect(() => sendUsage(event)).not.toThrow();
  });

  it('sendBeacon이 예외를 던지면 fetch keepalive로 보낸다', () => {
    beacon.mockImplementation(denied);
    sendUsage(event);
    expect(fetchMock).toHaveBeenCalledWith('/api/public/events', expect.objectContaining({ keepalive: true }));
  });

  it('randomUUID가 없으면 getRandomValues로 v4 UUID를 만든다', async () => {
    vi.stubGlobal('window', { localStorage: memoryStorage() });
    vi.stubGlobal('crypto', { getRandomValues: (bytes: Uint8Array) => bytes.fill(0xff) });
    sendUsage(event);
    const blob = beacon.mock.calls[0][1] as Blob;
    expect(JSON.parse(await blob.text()).visitorId).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
  });

  it('난수 생성 수단이 없으면 보내지 않는다', async () => {
    // 앞선 테스트가 남긴 메모리 번호가 없는 새 모듈로 확인한다.
    vi.resetModules();
    const fresh = await import('./usage');
    vi.stubGlobal('window', { localStorage: memoryStorage() });
    vi.stubGlobal('crypto', undefined);
    expect(() => fresh.sendUsage(event)).not.toThrow();
    expect(beacon).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('localStorage 접근 자체가 막혀도 메모리 번호로 보낸다', async () => {
    vi.stubGlobal('window', {
      get localStorage(): Storage {
        return denied();
      },
    });
    sendUsage(event);
    sendUsage(event);
    const ids = await Promise.all(
      beacon.mock.calls.map(async (call) => JSON.parse(await (call[1] as Blob).text()).visitorId),
    );
    expect(ids).toHaveLength(2);
    expect(ids[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(ids[1]).toBe(ids[0]);
  });

  it('자동화 브라우저에서는 아무것도 보내지 않는다', () => {
    vi.stubGlobal('navigator', { webdriver: true, sendBeacon: beacon });
    sendUsage(event);
    expect(beacon).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('서버에서는 아무것도 보내지 않는다', () => {
    vi.stubGlobal('window', undefined);
    sendUsage(event);
    expect(beacon).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('actionEventType', () => {
  it.each([
    ['order', 'ORDER_CLICK'],
    ['instagram', 'INSTAGRAM_CLICK'],
    ['directions', 'DIRECTIONS_CLICK'],
  ] as const)('%s → %s', (kind, type) => {
    expect(actionEventType(kind)).toBe(type);
  });
});
