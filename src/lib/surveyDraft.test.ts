import { describe, expect, it } from 'vitest';
import {
  buildSubmission,
  canMarkNewLaunch,
  checkedLabel,
  conditionLabel,
  entryProgress,
  foundEntry,
  hideAction,
  listingLabel,
  needsEvidence,
  partialCheckLabel,
  PURCHASE_MODE_LABELS,
  saveNotice,
  toggleResult,
} from './surveyDraft';
import type { SurveyListing } from './types';

const id = '11111111-1111-4111-8111-111111111111';
const listing = (over: Partial<SurveyListing>): SurveyListing => ({
  storeMenuId: '22222222-2222-4222-8222-222222222222',
  menuId: 1,
  active: true,
  hiddenReason: null,
  lastVerifiedAt: null,
  verifiedBy: null,
  purchaseMode: 'UNKNOWN',
  saleNote: null,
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
            purchaseMode: 'UNKNOWN',
            saleNote: '',
          },
        ],
      },
    });
  });

  it('방문과 제보는 링크와 날짜 없이 보낸다', () => {
    const r = buildSubmission(id, { 1: { result: 'FOUND', sourceType: 'VISIT', sourceUrl: 'https://stale' } }, []);
    expect(r).toEqual({
      ok: true,
      body: {
        sessionId: id,
        entries: [{ menuId: 1, result: 'FOUND', sourceType: 'VISIT', purchaseMode: 'UNKNOWN', saleNote: '' }],
      },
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
    expect(r).toEqual({
      ok: true,
      body: { sessionId: id, entries: [{ menuId: 1, result: 'FOUND', purchaseMode: 'UNKNOWN', saleNote: '' }] },
    });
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
      body: { sessionId: id, entries: [{ menuId: 1, result: 'FOUND', purchaseMode: 'UNKNOWN', saleNote: '' }] },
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
  const resent = '이전에 보낸 조사가 이미 저장되어 있어 이번 내용은 반영되지 않았습니다. 표에서 결과를 확인하세요.';

  it('이미 저장된 조사였다는 안내가 우선한다', () => {
    expect(saveNotice({ alreadyRecorded: true, recorded: 0, supplySignals: 0, fullSurvey: true })).toBe(resent);
    expect(saveNotice({ alreadyRecorded: true, recorded: 0, supplySignals: 1, fullSurvey: true })).toBe(resent);
  });

  it('공급 신호를 남겼으면 건수를 알린다', () => {
    expect(saveNotice({ alreadyRecorded: false, recorded: 2, supplySignals: 2, fullSurvey: true })).toBe('공급 신호 2건을 기록했습니다.');
  });

  it('알릴 것이 없으면 null이다', () => {
    expect(saveNotice({ alreadyRecorded: false, recorded: 2, supplySignals: 0, fullSurvey: true })).toBeNull();
    expect(saveNotice(undefined)).toBeNull();
  });

  it('부분 확인이면 정기 조사 기한이 그대로라고 알린다', () => {
    const partial = '일부 메뉴만 확인했어요. 정기 조사 기한은 그대로예요.';
    expect(saveNotice({ alreadyRecorded: false, recorded: 2, supplySignals: 0, fullSurvey: false })).toBe(partial);
    expect(saveNotice({ alreadyRecorded: false, recorded: 2, supplySignals: 1, fullSurvey: false })).toBe(
      `공급 신호 1건을 기록했습니다. ${partial}`,
    );
    expect(saveNotice({ alreadyRecorded: true, recorded: 0, supplySignals: 0, fullSurvey: false })).toBe(resent);
  });
});

describe('partialCheckLabel', () => {
  it('최근 조사보다 나중인 부분 확인을 한국 날짜로 표시한다', () => {
    expect(partialCheckLabel(null, '2026-12-20T03:00:00Z')).toBe('부분 확인 12월 20일');
    expect(partialCheckLabel('2026-12-19T03:00:00Z', '2026-12-20T15:00:00Z')).toBe('부분 확인 12월 21일');
  });

  it('부분 확인이 없거나 최근 조사보다 이르거나 같으면 null이다', () => {
    expect(partialCheckLabel(null, null)).toBeNull();
    expect(partialCheckLabel('2026-12-20T03:00:00Z', null)).toBeNull();
    expect(partialCheckLabel('2026-12-20T03:00:00Z', '2026-12-19T03:00:00Z')).toBeNull();
    expect(partialCheckLabel('2026-12-20T03:00:00Z', '2026-12-20T03:00:00Z')).toBeNull();
  });
});

describe('canMarkNewLaunch', () => {
  it('판매처가 없는 판매 확인에만 표시할 수 있다', () => {
    expect(canMarkNewLaunch(undefined, 'FOUND')).toBe(true);
    expect(canMarkNewLaunch(listing({}), 'FOUND')).toBe(false);
    expect(canMarkNewLaunch(listing({ active: false }), 'FOUND')).toBe(false);
    expect(canMarkNewLaunch(listing({ hiddenReason: 'ADMIN' }), 'FOUND')).toBe(false);
    expect(canMarkNewLaunch(undefined, 'NOT_FOUND')).toBe(false);
    expect(canMarkNewLaunch(undefined, 'ENDED')).toBe(false);
    expect(canMarkNewLaunch(undefined, 'INCONCLUSIVE')).toBe(false);
  });
});

describe('buildSubmission 신규 출시', () => {
  const post = {
    result: 'FOUND',
    sourceType: 'PUBLIC_POST',
    sourceUrl: 'https://a',
    sourcePublishedOn: '2026-12-20',
    newLaunch: true,
  } as const;
  const entriesOf = (...args: Parameters<typeof buildSubmission>) => {
    const r = buildSubmission(...args);
    if (!r.ok) throw new Error(r.message);
    return r.body.entries;
  };

  it('새 판매처의 FOUND에 표시한 신규 출시를 싣는다', () => {
    expect(entriesOf(id, { 1: post }, [])[0]).toHaveProperty('newLaunch', true);
    const visit = { result: 'FOUND', sourceType: 'VISIT', newLaunch: true } as const;
    expect(entriesOf(id, { 1: visit }, [])[0]).toHaveProperty('newLaunch', true);
  });

  it('판매처가 이미 있으면 체크가 남아 있어도 싣지 않는다', () => {
    expect(entriesOf(id, { 1: post }, [listing({ active: false })])[0]).not.toHaveProperty('newLaunch');
    expect(entriesOf(id, { 1: post }, [listing({})])[0]).not.toHaveProperty('newLaunch');
  });

  it('FOUND가 아니거나 표시하지 않았으면 싣지 않는다', () => {
    expect(entriesOf(id, { 1: { ...post, result: 'NOT_FOUND' } }, [])[0]).not.toHaveProperty('newLaunch');
    expect(entriesOf(id, { 1: { ...post, newLaunch: false } }, [])[0]).not.toHaveProperty('newLaunch');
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

describe('PURCHASE_MODE_LABELS', () => {
  it('구매 방식의 한글 이름', () => {
    expect(PURCHASE_MODE_LABELS).toEqual({
      UNKNOWN: '확인 안 됨',
      WALK_IN: '방문 구매',
      RESERVATION: '예약 전용',
      DELIVERY_ONLY: '택배 전용',
    });
  });
});

describe('foundEntry', () => {
  it('판매처가 없으면 기본값으로 채운다', () => {
    expect(foundEntry(undefined)).toEqual({ result: 'FOUND', purchaseMode: 'UNKNOWN', saleNote: '' });
  });
  it('현재 값을 미리 채운다', () => {
    expect(foundEntry(listing({ purchaseMode: 'RESERVATION', saleNote: '금·토만' }))).toEqual({
      result: 'FOUND',
      purchaseMode: 'RESERVATION',
      saleNote: '금·토만',
    });
  });
});

describe('buildSubmission 구매 방식과 판매 조건', () => {
  const visit = { result: 'FOUND', sourceType: 'VISIT' } as const;
  it('새 판매처의 FOUND는 구매 방식(기본 UNKNOWN)과 다듬은 판매 조건을 싣는다', () => {
    expect(buildSubmission(id, { 1: visit }, [])).toEqual({
      ok: true,
      body: {
        sessionId: id,
        entries: [{ menuId: 1, result: 'FOUND', sourceType: 'VISIT', purchaseMode: 'UNKNOWN', saleNote: '' }],
      },
    });
    const r = buildSubmission(id, { 1: { ...visit, purchaseMode: 'DELIVERY_ONLY', saleNote: '  택배만 ' } }, []);
    expect(r.ok && r.body.entries).toEqual([
      { menuId: 1, result: 'FOUND', sourceType: 'VISIT', purchaseMode: 'DELIVERY_ONLY', saleNote: '택배만' },
    ]);
  });
  it('근거가 필요 없는 FOUND도 싣는다(빈 문자열은 지우기)', () => {
    const r = buildSubmission(id, { 1: { result: 'FOUND', purchaseMode: 'WALK_IN', saleNote: '   ' } }, [listing({})]);
    expect(r.ok && r.body.entries).toEqual([{ menuId: 1, result: 'FOUND', purchaseMode: 'WALK_IN', saleNote: '' }]);
  });
  it('공개 게시물 FOUND도 싣는다', () => {
    const r = buildSubmission(
      id,
      {
        1: {
          result: 'FOUND',
          sourceType: 'PUBLIC_POST',
          sourceUrl: 'https://x',
          sourcePublishedOn: '2026-12-20',
          purchaseMode: 'RESERVATION',
          saleNote: '예약',
        },
      },
      [],
    );
    expect(r.ok && r.body.entries).toEqual([
      {
        menuId: 1,
        result: 'FOUND',
        sourceType: 'PUBLIC_POST',
        sourceUrl: 'https://x',
        sourcePublishedAt: '2026-12-20T00:00:00+09:00',
        purchaseMode: 'RESERVATION',
        saleNote: '예약',
      },
    ]);
  });
  it('FOUND가 아니면 싣지 않는다', () => {
    const r = buildSubmission(id, { 1: { result: 'NOT_FOUND', purchaseMode: 'WALK_IN', saleNote: 'x' } }, []);
    expect(r.ok && r.body.entries).toEqual([{ menuId: 1, result: 'NOT_FOUND' }]);
  });
  it('판매 조건이 500자를 넘으면 거부한다', () => {
    const msg = { ok: false, message: '판매 조건은 500자 이하여야 합니다' };
    expect(buildSubmission(id, { 1: { ...visit, saleNote: 'a'.repeat(501) } }, [])).toEqual(msg);
    expect(buildSubmission(id, { 1: { ...visit, saleNote: 'a'.repeat(500) } }, []).ok).toBe(true);
    expect(buildSubmission(id, { 1: { ...visit, saleNote: ` ${'a'.repeat(500)} ` } }, []).ok).toBe(true);
    expect(buildSubmission(id, { 1: { result: 'FOUND', saleNote: 'a'.repeat(501) } }, [listing({})])).toEqual(msg);
  });
});

describe('conditionLabel', () => {
  it('구매 방식과 판매 조건을 · 로 잇는다', () => {
    expect(conditionLabel(listing({ purchaseMode: 'RESERVATION', saleNote: '금·토만' }))).toBe('예약 전용 · 금·토만');
    expect(conditionLabel(listing({ purchaseMode: 'DELIVERY_ONLY' }))).toBe('택배 전용');
    expect(conditionLabel(listing({ saleNote: '금·토만' }))).toBe('금·토만');
  });
  it('확인되지 않았으면 비운다', () => {
    expect(conditionLabel(listing({}))).toBe('');
    expect(conditionLabel(listing({ saleNote: '' }))).toBe('');
  });
});

describe('toggleResult', () => {
  it('빈 초안에 판매 확인을 고르면 현재 판매처 값을 채운다', () => {
    const current = listing({ purchaseMode: 'RESERVATION', saleNote: '금·토만' });
    expect(toggleResult({}, 1, 'FOUND', current)).toEqual({ 1: foundEntry(current) });
  });

  it('같은 결과를 다시 누르면 해제되어 제출 항목에서 빠진다', () => {
    const draft = toggleResult(toggleResult({}, 1, 'NOT_FOUND', undefined), 2, 'ENDED', undefined);
    const next = toggleResult(draft, 1, 'NOT_FOUND', undefined);
    expect(next).toEqual({ 2: { result: 'ENDED' } });
    expect(buildSubmission(id, next, [])).toEqual({
      ok: true,
      body: { sessionId: id, entries: [{ menuId: 2, result: 'ENDED' }] },
    });
  });

  it('판매 확인이 아닌 결과로 바꾸면 근거와 신규 출시 표시를 지운다', () => {
    const draft = {
      1: {
        result: 'FOUND' as const,
        sourceType: 'PUBLIC_POST' as const,
        sourceUrl: 'https://example.com/p',
        sourcePublishedOn: '2026-12-01',
        newLaunch: true,
        purchaseMode: 'WALK_IN' as const,
        saleNote: '주말만',
      },
    };
    expect(toggleResult(draft, 1, 'NOT_FOUND', undefined)).toEqual({
      1: { result: 'NOT_FOUND', purchaseMode: 'WALK_IN', saleNote: '주말만' },
    });
    expect(draft[1].result).toBe('FOUND');
  });

  it('다른 결과에서 판매 확인으로 바꾸면 판매 조건을 채운다', () => {
    expect(toggleResult({ 1: { result: 'ENDED' } }, 1, 'FOUND', undefined)).toEqual({ 1: foundEntry(undefined) });
  });
});

describe('entryProgress', () => {
  it('입력한 메뉴 수를 알려 준다', () => {
    const draft = { 1: { result: 'NOT_FOUND' as const }, 2: { result: 'INCONCLUSIVE' as const } };
    expect(entryProgress(5, draft)).toBe('5개 메뉴 중 2개 입력 · 전부 입력하면 정기 조사로 기록돼요');
  });
});
