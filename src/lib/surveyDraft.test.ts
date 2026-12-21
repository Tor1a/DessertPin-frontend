import { describe, expect, it } from 'vitest';
import { buildSubmission, checkedLabel, hideAction, listingLabel, needsEvidence, saveNotice } from './surveyDraft';
import type { SurveyListing } from './types';

const id = '11111111-1111-4111-8111-111111111111';
const listing = (over: Partial<SurveyListing>): SurveyListing => ({
  storeMenuId: '22222222-2222-4222-8222-222222222222',
  menuId: 1,
  active: true,
  hiddenReason: null,
  lastVerifiedAt: null,
  ...over,
});

describe('needsEvidence', () => {
  it('새 판매처와 종료한 판매처를 되살릴 때만 근거가 필요하다', () => {
    expect(needsEvidence(undefined, 'FOUND')).toBe(true);
    expect(needsEvidence(listing({ active: false }), 'FOUND')).toBe(true);
    expect(needsEvidence(listing({}), 'FOUND')).toBe(false);
    expect(needsEvidence(listing({ hiddenReason: 'STALE' }), 'FOUND')).toBe(false);
    expect(needsEvidence(undefined, 'NOT_FOUND')).toBe(false);
    expect(needsEvidence(listing({ hiddenReason: 'ADMIN' }), 'FOUND')).toBe(false);
    expect(needsEvidence(listing({ active: false }), 'FOUND')).toBe(true);
    expect(needsEvidence(listing({ active: false, hiddenReason: 'ADMIN' }), 'FOUND')).toBe(true);
  });
});

describe('buildSubmission', () => {
  it('판정이 없으면 거부한다', () => {
    expect(buildSubmission(id, {}, [])).toEqual({ ok: false, message: '판정을 하나 이상 고르세요' });
  });

  it('새 판매처는 근거 종류가 필요하다', () => {
    expect(buildSubmission(id, { 1: { result: 'FOUND' } }, [])).toEqual({
      ok: false,
      message: '새 판매처는 근거 종류를 골라야 합니다',
    });
  });

  it('공개 게시물은 링크와 게시일이 필요하다', () => {
    expect(
      buildSubmission(id, { 1: { result: 'FOUND', sourceType: 'PUBLIC_POST', sourceUrl: 'https://x' } }, []),
    ).toEqual({ ok: false, message: '공개 게시물은 링크와 게시일이 필요합니다' });
  });

  it('공개 게시물 링크는 http(s)로 시작해야 한다', () => {
    const bad = buildSubmission(
      id,
      { 1: { result: 'FOUND', sourceType: 'PUBLIC_POST', sourceUrl: 'ftp://a', sourcePublishedOn: '2026-12-20' } },
      [],
    );
    expect(bad).toEqual({ ok: false, message: '링크는 http:// 또는 https://로 시작해야 합니다' });
    const upper = buildSubmission(
      id,
      { 1: { result: 'FOUND', sourceType: 'PUBLIC_POST', sourceUrl: 'HTTPS://a', sourcePublishedOn: '2026-12-20' } },
      [],
    );
    expect(upper.ok).toBe(true);
  });

  it('공개 게시물 근거를 KST 자정으로 보낸다', () => {
    const r = buildSubmission(
      id,
      {
        1: {
          result: 'FOUND',
          sourceType: 'PUBLIC_POST',
          sourceUrl: 'https://a',
          sourcePublishedOn: '2026-12-20',
        },
      },
      [],
    );
    expect(r).toEqual({
      ok: true,
      body: {
        sessionId: id,
        entries: [
          {
            menuId: 1,
            result: 'FOUND',
            sourceType: 'PUBLIC_POST',
            sourceUrl: 'https://a',
            sourcePublishedAt: '2026-12-20T00:00:00+09:00',
          },
        ],
      },
    });
  });

  it('방문과 제보는 링크와 날짜 없이 보낸다', () => {
    const r = buildSubmission(id, { 1: { result: 'FOUND', sourceType: 'VISIT', sourceUrl: 'https://stale' } }, []);
    expect(r).toEqual({
      ok: true,
      body: { sessionId: id, entries: [{ menuId: 1, result: 'FOUND', sourceType: 'VISIT' }] },
    });
  });

  it('근거가 필요 없는 판정에는 근거 필드를 보내지 않는다', () => {
    const r = buildSubmission(id, { 1: { result: 'NOT_FOUND' }, 2: { result: 'ENDED', sourceType: 'VISIT' } }, []);
    expect(r).toEqual({
      ok: true,
      body: {
        sessionId: id,
        entries: [
          { menuId: 1, result: 'NOT_FOUND' },
          { menuId: 2, result: 'ENDED' },
        ],
      },
    });
  });

  it('이미 판매처가 있는 FOUND는 근거 없이도 보낸다', () => {
    const r = buildSubmission(id, { 1: { result: 'FOUND' } }, [listing({})]);
    expect(r).toEqual({ ok: true, body: { sessionId: id, entries: [{ menuId: 1, result: 'FOUND' }] } });
  });
});

describe('checkedLabel', () => {
  const now = new Date('2026-12-21T05:00:00Z');
  it('한국 날짜 기준으로 표시한다', () => {
    expect(checkedLabel(null, now)).toBe('미조사');
    expect(checkedLabel('2026-12-21T01:00:00Z', now)).toBe('오늘');
    expect(checkedLabel('2026-12-20T14:00:00Z', now)).toBe('어제');
    expect(checkedLabel('2026-12-13T05:00:00Z', now)).toBe('8일 전');
  });
});

describe('buildSubmission 숨김·종료 판매처', () => {
  it('운영자가 내린 활성 판매처는 근거 없이 보낸다', () => {
    const l = listing({ hiddenReason: 'ADMIN' });
    expect(buildSubmission(id, { 1: { result: 'FOUND' } }, [l])).toEqual({
      ok: true,
      body: { sessionId: id, entries: [{ menuId: 1, result: 'FOUND' }] },
    });
  });

  it('종료한 판매처를 되살리려면 근거가 필요하다', () => {
    const ended = listing({ active: false });
    const endedHidden = listing({ active: false, hiddenReason: 'ADMIN' });
    for (const l of [ended, endedHidden]) {
      expect(buildSubmission(id, { 1: { result: 'FOUND' } }, [l])).toEqual({
        ok: false,
        message: '새 판매처는 근거 종류를 골라야 합니다',
      });
      expect(buildSubmission(id, { 1: { result: 'FOUND', sourceType: 'VISIT' } }, [l]).ok).toBe(true);
    }
  });
});

describe('saveNotice', () => {
  it('이미 저장된 조사였을 때만 안내를 돌려준다', () => {
    expect(saveNotice({ alreadyRecorded: true, recorded: 0 })).toBe(
      '이전에 보낸 조사가 이미 저장되어 있어 이번 내용은 반영되지 않았습니다. 표에서 결과를 확인하세요.',
    );
    expect(saveNotice({ alreadyRecorded: false, recorded: 2 })).toBeNull();
    expect(saveNotice(undefined)).toBeNull();
  });
});

describe('hideAction', () => {
  it('숨김 사유가 있으면 다시 올리기, 없으면 내리기다', () => {
    expect(hideAction(listing({}))).toBe('HIDE');
    expect(hideAction(listing({ active: false }))).toBe('HIDE');
    expect(hideAction(listing({ hiddenReason: 'STALE' }))).toBe('UNHIDE');
    expect(hideAction(listing({ hiddenReason: 'ADMIN' }))).toBe('UNHIDE');
    expect(hideAction(listing({ active: false, hiddenReason: 'STALE' }))).toBe('UNHIDE');
  });
});

describe('listingLabel', () => {
  it('상태를 괄호 없이 풀어 쓴다', () => {
    expect(listingLabel(listing({}))).toBe('');
    expect(listingLabel(listing({ active: false }))).toBe('판매 종료');
    expect(listingLabel(listing({ hiddenReason: 'STALE' }))).toBe('숨김(근거 미발견)');
    expect(listingLabel(listing({ hiddenReason: 'ADMIN' }))).toBe('숨김(운영자)');
    expect(listingLabel(listing({ active: false, hiddenReason: 'ADMIN' }))).toBe('판매 종료, 숨김(운영자)');
  });
});
