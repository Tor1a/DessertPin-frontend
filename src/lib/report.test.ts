import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildChoiceReport, buildReport, CHANGE_CHOICES, reportResultMessage, seenOnRange, sendChoiceReport, sendReport, type ReportInput } from './report';

const VISITOR = '11111111-2222-4333-8444-555555555555';
const STORE = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const INVALID = { ok: false, error: '입력한 내용을 확인해 주세요.' };
// 2026-12-28 00:30 KST. UTC로는 아직 27일이다.
const NOW = '2026-12-27T15:30:00Z';

const listed: ReportInput = { kind: 'NEW_STORE', visitorId: VISITOR, menuSlug: 'butter-tteok', storeId: STORE, now: NOW };
const unlisted: ReportInput = { ...listed, storeId: null, storeName: '새 가게', areaSlug: 'seongsu' };

describe('buildReport', () => {
  it('목록의 매장을 고르면 매장 번호만 보낸다', () => {
    const result = buildReport({ ...listed, storeName: '남은 입력', storeLink: 'javascript:alert(1)', areaSlug: 'seongsu' });
    expect(result).toEqual({
      ok: true,
      body: { visitorId: VISITOR, kind: 'NEW_STORE', menuSlug: 'butter-tteok', storeId: STORE },
    });
  });

  it('목록에 없으면 이름·상권·링크를 다듬어 보낸다', () => {
    const result = buildReport({
      ...unlisted,
      storeName: '  새 가게 ',
      storeLink: ' https://instagram.com/new ',
      seenOn: '2026-12-28',
      evidenceUrl: 'HTTP://example.com/post',
      purchaseMode: 'WALK_IN',
      note: ' 오늘 봤어요 ',
    });
    expect(result).toEqual({
      ok: true,
      body: {
        visitorId: VISITOR,
        kind: 'NEW_STORE',
        menuSlug: 'butter-tteok',
        storeName: '새 가게',
        areaSlug: 'seongsu',
        storeLink: 'https://instagram.com/new',
        seenOn: '2026-12-28',
        evidenceUrl: 'HTTP://example.com/post',
        purchaseMode: 'WALK_IN',
        note: '오늘 봤어요',
      },
    });
  });

  it('빈 선택 항목은 본문에서 뺀다', () => {
    const result = buildReport({ ...listed, seenOn: '', evidenceUrl: '  ', purchaseMode: '', note: ' ' });
    expect(result.ok && Object.keys(result.body)).toEqual(['visitorId', 'kind', 'menuSlug', 'storeId']);
  });

  it('판매 종료는 매장 번호가 필수이고 다른 항목은 보내지 않는다', () => {
    expect(buildReport({ ...listed, kind: 'ENDED', note: '남은 입력' })).toEqual({
      ok: true,
      body: { visitorId: VISITOR, kind: 'ENDED', menuSlug: 'butter-tteok', storeId: STORE },
    });
    expect(buildReport({ ...unlisted, kind: 'ENDED' })).toEqual(INVALID);
  });

  it.each([
    ['방문자 번호 없음', { visitorId: '' }],
    ['메뉴 없음', { menuSlug: '' }],
    ['이름 없음', { storeName: '   ' }],
    ['상권 없음', { areaSlug: '' }],
    ['이름 51자', { storeName: '가'.repeat(51) }],
    ['매장 링크 301자', { storeLink: `https://a.com/${'a'.repeat(287)}` }],
    ['근거 링크 501자', { evidenceUrl: `https://a.com/${'a'.repeat(487)}` }],
    ['메모 201자', { note: '가'.repeat(201) }],
    ['매장 링크 스킴', { storeLink: 'javascript:alert(1)' }],
    ['근거 링크 스킴', { evidenceUrl: 'ftp://example.com' }],
    ['스킴 없는 링크', { evidenceUrl: 'instagram.com/new' }],
    ['주소 없는 링크', { evidenceUrl: 'https://' }],
    ['NUL 문자', { note: 'a\u0000b' }],
    ['메모의 폭 없는 문자', { note: '\u2764\u200d\u{1f525}' }],
    ['이름의 제어 문자', { storeName: '새\t가게' }],
    ['호스트 없는 링크', { evidenceUrl: 'https:///x' }],
    ['링크의 유니코드 공백', { storeLink: 'https://a.com/\u3000b' }],
    ['내일', { seenOn: '2026-12-29' }],
    ['61일 전', { seenOn: '2026-10-28' }],
    ['없는 날짜', { seenOn: '2026-11-31' }],
    ['날짜 형식 아님', { seenOn: '어제' }],
  ] as [string, Partial<ReportInput>][])('%s이면 거절한다', (_, patch) => {
    expect(buildReport({ ...unlisted, ...patch })).toEqual(INVALID);
  });

  it.each([
    ['이름 50자', { storeName: '가'.repeat(50) }],
    ['매장 링크 300자', { storeLink: `https://a.com/${'a'.repeat(286)}` }],
    ['근거 링크 500자', { evidenceUrl: `https://a.com/${'a'.repeat(486)}` }],
    ['메모 200자', { note: '가'.repeat(200) }],
    ['KST 오늘', { seenOn: '2026-12-28' }],
    ['60일 전', { seenOn: '2026-10-29' }],
  ] as [string, Partial<ReportInput>][])('%s은 받는다', (_, patch) => {
    expect(buildReport({ ...unlisted, ...patch }).ok).toBe(true);
  });
});

describe('buildChoiceReport', () => {
  const input = { visitorId: VISITOR, menuSlug: 'butter-tteok', storeId: STORE, now: NOW };
  const base = { visitorId: VISITOR, menuSlug: 'butter-tteok', storeId: STORE };

  it('선택지는 다섯 가지다', () => {
    expect(CHANGE_CHOICES).toEqual([
      ['ENDED', '판매가 끝났어요'],
      ['PRICE', '가격이 달라요'],
      ['DAYS', '판매 요일이 달라요'],
      ['RESERVATION', '예약 방식이 달라요'],
      ['OTHER', '기타'],
    ]);
  });

  it('endedChoiceSendsEnded', () => {
    expect(buildChoiceReport('ENDED', { ...input, note: '남은 입력', evidenceUrl: 'https://a.com' })).toEqual({
      ok: true,
      body: { ...base, kind: 'ENDED' },
    });
  });

  it('priceChoiceSendsChange', () => {
    expect(buildChoiceReport('PRICE', { ...input, note: ' 올랐어요 ', evidenceUrl: ' https://a.com/p ' })).toEqual({
      ok: true,
      body: { ...base, kind: 'CHANGE', changeField: 'PRICE', evidenceUrl: 'https://a.com/p', note: '올랐어요' },
    });
  });

  it.each(['DAYS', 'RESERVATION', 'OTHER'] as const)('%s은 빈 선택 항목 없이 CHANGE로 보낸다', (choice) => {
    expect(buildChoiceReport(choice, { ...input, note: '', evidenceUrl: '' })).toEqual({
      ok: true,
      body: { ...base, kind: 'CHANGE', changeField: choice },
    });
  });

  it.each([
    ['매장 없음', { storeId: null }],
    ['메모 201자', { note: '가'.repeat(201) }],
    ['근거 링크 스킴', { evidenceUrl: 'javascript:alert(1)' }],
  ] as [string, Partial<Parameters<typeof buildChoiceReport>[1]>][])(
    '정보 수정은 %s이면 거절한다',
    (_, patch) => {
      expect(buildChoiceReport('PRICE', { ...input, ...patch })).toEqual(INVALID);
    },
  );

  it('CHANGE는 항목이 필수다', () => {
    expect(buildReport({ ...listed, kind: 'CHANGE' })).toEqual(INVALID);
  });
});

describe('seenOnRange', () => {
  it('KST 기준 60일 전부터 오늘까지다', () => {
    expect(seenOnRange(NOW)).toEqual({ min: '2026-10-29', max: '2026-12-28' });
  });
});

describe('reportResultMessage', () => {
  it.each([
    [204, '제보해 주셔서 고마워요. 확인 후 반영할게요.'],
    [400, '입력한 내용을 확인해 주세요.'],
    ['network', '잠시 후 다시 시도해 주세요.'],
    [500, '잠시 후 다시 시도해 주세요.'],
  ] as [number | 'network', string][])('%s', (status, message) => {
    expect(reportResultMessage(status)).toBe(message);
  });
});

describe('sendReport', () => {
  const body = { visitorId: VISITOR, kind: 'ENDED', menuSlug: 'butter-tteok', storeId: STORE } as const;

  afterEach(() => vi.unstubAllGlobals());

  it('JSON으로 보내고 상태 코드를 돌려준다', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 204 });
    vi.stubGlobal('fetch', fetchMock);
    await expect(sendReport(body)).resolves.toBe(204);
    expect(fetchMock).toHaveBeenCalledWith('/api/public/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  });

  it('연결에 실패하면 network다', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(sendReport(body)).resolves.toBe('network');
  });
});

describe('sendChoiceReport', () => {
  afterEach(() => vi.unstubAllGlobals());

  // 입력 형식은 보내기 전에 거르므로 카드 제보의 400은 이미 판매처가 아니라는 뜻이다. 고칠 입력을 안내하지 않는다.
  it.each(CHANGE_CHOICES)('%s 제보의 400은 접수(204)로 본다', async (choice) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 400 }));
    const report = buildChoiceReport(choice, {
      visitorId: VISITOR,
      menuSlug: 'butter-tteok',
      storeId: STORE,
      now: '2026-12-29T00:00:00Z',
    });
    if (!report.ok) throw new Error(report.error);
    await expect(sendChoiceReport(report.body)).resolves.toBe(204);
  });

  it.each([204, 500])('%s 응답은 그대로 돌려준다', async (status) => {
    const body = { visitorId: VISITOR, kind: 'ENDED', menuSlug: 'butter-tteok', storeId: STORE } as const;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status }));
    await expect(sendChoiceReport(body)).resolves.toBe(status);
  });
});
