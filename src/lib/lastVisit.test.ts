import { afterEach, describe, expect, it, vi } from 'vitest';
import { LAST_VISIT_KEY, nextLastVisit, parseLastVisit } from './lastVisit';

const now = new Date('2026-12-29T12:00:00.000Z');
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

describe('nextLastVisit', () => {
  it('저장 키가 정해져 있다', () => {
    expect(LAST_VISIT_KEY).toBe('dessertpin.lastVisit');
  });

  it('firstVisitBaselineNull', () => {
    expect(nextLastVisit(null, now)).toEqual({ seenAt: now.toISOString(), baseline: null });
  });

  it('withinThirtyMinutesKeepsBaseline', () => {
    const baseline = ago(600);
    expect(nextLastVisit({ seenAt: ago(29), baseline }, now)).toEqual({ seenAt: now.toISOString(), baseline });
    expect(nextLastVisit({ seenAt: ago(1), baseline: null }, now).baseline).toBeNull();
  });

  it.each([30, 3000])('afterThirtyMinutesBaselineIsPrevSeenAt (%i분)', (minutes) => {
    expect(nextLastVisit({ seenAt: ago(minutes), baseline: ago(9000) }, now)).toEqual({
      seenAt: now.toISOString(),
      baseline: ago(minutes),
    });
  });
});

describe('parseLastVisit', () => {
  it.each([null, '{', 'null', '{}', '{"seenAt":"어제","baseline":null}'])('%s이면 null', (raw) => {
    expect(parseLastVisit(raw)).toBeNull();
  });

  it('깨진 baseline은 없는 것으로 본다', () => {
    expect(parseLastVisit(JSON.stringify({ seenAt: ago(1), baseline: 'x' }))).toEqual({ seenAt: ago(1), baseline: null });
  });
});

describe('touchLastVisit', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('storageThrowsFallsBackToMemory', async () => {
    const denied = () => {
      throw new Error('SecurityError');
    };
    vi.stubGlobal('localStorage', { getItem: denied, setItem: denied, removeItem: denied });
    vi.resetModules();
    const m = await import('./lastVisit');
    m.touchLastVisit(new Date(ago(60)));
    expect(m.readBaseline()).toBeNull();
    m.touchLastVisit(now);
    expect(m.readBaseline()).toBe(ago(60));
  });
});
