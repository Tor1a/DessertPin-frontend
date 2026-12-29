import { afterEach, describe, expect, it, vi } from 'vitest';
import { rememberRequest, requestedRecently, sendAreaRequest } from './areaRequest';

const NOW = new Date('2026-12-29T12:00:00Z');
const KEY = 'yeonnam/butter-tteok';
const DAY_MS = 24 * 60 * 60 * 1000;
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

describe('requestedRecently', () => {
  it('30일 안에 요청했으면 true', () => {
    expect(requestedRecently(JSON.stringify({ [KEY]: ago(30 * DAY_MS - 1) }), KEY, NOW)).toBe(true);
  });

  it('30일이 지나면 false', () => {
    expect(requestedRecently(JSON.stringify({ [KEY]: ago(30 * DAY_MS) }), KEY, NOW)).toBe(false);
  });

  it('다른 상권·메뉴의 기록은 보지 않는다', () => {
    expect(requestedRecently(JSON.stringify({ 'seongsu/butter-tteok': ago(0) }), KEY, NOW)).toBe(false);
  });

  it.each([null, '', 'x', 'null', '[]', '5', `{"${KEY}":"x"}`, `{"${KEY}":5}`])('깨진 값 %s는 false', (raw) => {
    expect(requestedRecently(raw, KEY, NOW)).toBe(false);
  });
});

describe('rememberRequest', () => {
  it('기존 기록에 더해 지금 시각을 적는다', () => {
    const raw = JSON.stringify({ 'seongsu/butter-tteok': ago(DAY_MS) });
    expect(JSON.parse(rememberRequest(raw, KEY, NOW))).toEqual({
      'seongsu/butter-tteok': ago(DAY_MS),
      [KEY]: NOW.toISOString(),
    });
  });

  it('지났거나 깨진 기록은 버린다', () => {
    const raw = JSON.stringify({ 'a/b': ago(31 * DAY_MS), 'c/d': 'x' });
    expect(JSON.parse(rememberRequest(raw, KEY, NOW))).toEqual({ [KEY]: NOW.toISOString() });
    expect(JSON.parse(rememberRequest('x', KEY, NOW))).toEqual({ [KEY]: NOW.toISOString() });
  });
});

describe('sendAreaRequest', () => {
  const body = { visitorId: '11111111-1111-4111-8111-111111111111', areaSlug: 'yeonnam', menuSlug: 'butter-tteok' };

  afterEach(() => vi.unstubAllGlobals());

  it('JSON으로 보내고 204면 true', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 204 });
    vi.stubGlobal('fetch', fetchMock);
    await expect(sendAreaRequest(body)).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/api/public/area-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  });

  it.each([400, 500])('%s면 false', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status }));
    await expect(sendAreaRequest(body)).resolves.toBe(false);
  });

  it('연결에 실패하면 false', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(sendAreaRequest(body)).resolves.toBe(false);
  });
});
