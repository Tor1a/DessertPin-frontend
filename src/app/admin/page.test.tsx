// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AdminHomePage from './page';

const adminFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/adminFetch', () => ({ adminFetch }));

const run = {
  startedAt: '2026-12-29T21:40:00Z',
  finishedAt: null,
  attempted: 0,
  verified: 0,
  hidden: 0,
  revived: 0,
  searches: 0,
  dailyLimit: 500,
  quotaHit: false,
  error: null as string | null,
  running: true,
};

const dashboard = (blogRecheck: typeof run) => ({
  survey: { todo: 0, top: [] },
  promotable: [],
  nearPromotion: [],
  discoveries: { pending: 0 },
  searches: { unmatched: 0, withCandidates: 0 },
  noStoreViews: { recordingSince: null, top: [] },
  blogRecheck,
});

describe('AdminHomePage', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('대시보드를 다시 읽어 오면 앞선 오류를 지우고, 실행 오류를 보인다', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.useFakeTimers();
    const finished = { ...run, running: false, error: 'AUTH_FAILED' };
    adminFetch
      .mockResolvedValueOnce(dashboard(run))
      .mockResolvedValueOnce(finished) // 첫 번째 폴링
      .mockRejectedValueOnce(new Error('대시보드 실패'))
      .mockResolvedValueOnce(finished) // 두 번째 폴링
      .mockResolvedValueOnce(dashboard(finished));

    const el = document.createElement('div');
    const root = createRoot(el);
    await act(async () => root.render(<AdminHomePage />));

    await act(async () => vi.advanceTimersByTimeAsync(3000));
    expect(el.textContent).toContain('대시보드 실패');

    await act(async () => vi.advanceTimersByTimeAsync(3000));
    expect(el.textContent).not.toContain('대시보드 실패');
    expect(el.textContent).toContain('네이버 API 인증에 실패했어요');

    await act(async () => root.unmount());
  });
});
