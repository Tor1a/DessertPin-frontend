import { describe, expect, it } from 'vitest';
import {
  evidenceLines,
  newLaunchLine,
  normalizeMenuDetail,
  parseTagList,
  searchEvidenceLine,
  statusSinceLabel,
  parseDescription,
  photoUploadError,
} from './menuIntro';
import type { MenuEvidence, SearchEvidence } from './types';

const search = (over: Partial<SearchEvidence> = {}): SearchEvidence => ({
  recentAvg: 5,
  baselineAvg: 2,
  riseRatio: 3.24,
  recentFrom: '2026-12-21',
  recentTo: '2026-12-27',
  source: 'naver-datalab',
  weekly: [],
  ...over,
});

const evidence = (over: Partial<MenuEvidence> = {}): MenuEvidence => ({
  search: search(),
  newLaunchStoreCount: 4,
  newLaunchWindowDays: 60,
  ...over,
});

const ratioLine = (ratio: string) =>
  `네이버 검색 관심도가 최근 7일(12월 21일~12월 27일) 평균이 직전 28일보다 ${ratio}배예요`;
const NEW_SEARCH_LINE =
  '네이버 검색 관심도: 직전 28일에는 검색이 거의 없다가 최근 7일(12월 21일~12월 27일)에 검색되기 시작했어요';
const STORE_LINE = '최근 60일 안에 새로 출시를 확인한 개인 매장 4곳';

describe('searchEvidenceLine', () => {
  it.each([
    [3.24, '3.2'],
    [2, '2.0'],
    [1.05, '1.1'],
  ])('배수 %s는 %s배로 적는다', (riseRatio, shown) => {
    expect(searchEvidenceLine(search({ riseRatio }))).toBe(ratioLine(shown));
  });

  it.each([1.04, 1, 0.4, 0])('반올림한 배수가 1.1 미만이면(%s) 적지 않는다', (riseRatio) => {
    expect(searchEvidenceLine(search({ riseRatio }))).toBeNull();
  });

  it('배수가 없고 최근 평균이 있으면 검색되기 시작했다고 적는다', () => {
    expect(searchEvidenceLine(search({ riseRatio: null, baselineAvg: 0 }))).toBe(NEW_SEARCH_LINE);
  });

  it('배수가 없고 최근 평균도 0이면 null', () => {
    expect(searchEvidenceLine(search({ riseRatio: null, baselineAvg: 0, recentAvg: 0 }))).toBeNull();
  });

  it('검색 근거가 없으면 null', () => {
    expect(searchEvidenceLine(null)).toBeNull();
  });
});

describe('newLaunchLine · evidenceLines', () => {
  it('새로 출시를 확인한 매장 수를 적는다', () => {
    expect(newLaunchLine(evidence())).toBe(STORE_LINE);
  });

  it('매장이 0곳이거나 근거가 없으면 null', () => {
    expect(newLaunchLine(evidence({ newLaunchStoreCount: 0 }))).toBeNull();
    expect(newLaunchLine(null)).toBeNull();
  });

  it('검색 줄, 매장 줄 순서로 있는 것만 돌려준다', () => {
    expect(evidenceLines(evidence())).toEqual([ratioLine('3.2'), STORE_LINE]);
    expect(evidenceLines(evidence({ search: null }))).toEqual([STORE_LINE]);
    expect(evidenceLines(evidence({ newLaunchStoreCount: 0 }))).toEqual([ratioLine('3.2')]);
    expect(evidenceLines(null)).toEqual([]);
  });
});

describe('statusSinceLabel', () => {
  it('한국 날짜로 시작일을 적는다', () => {
    expect(statusSinceLabel('2026-12-02T16:00:00Z', null)).toBe('12월 3일부터');
  });

  it('공개 사유가 있으면 뒤에 붙인다', () => {
    expect(statusSinceLabel('2026-12-02T16:00:00Z', '판매처가 늘었어요')).toBe('12월 3일부터 · 판매처가 늘었어요');
  });

  it('시작일이 없으면 null', () => {
    expect(statusSinceLabel(null, '판매처가 늘었어요')).toBeNull();
  });
});

describe('normalizeMenuDetail', () => {
  const base = { slug: 'dujjonku', name: '두쫀쿠', status: 'TRENDING', trendingAt: null } as const;

  it('예전 백엔드 응답에는 빈 값을 채운다', () => {
    expect(normalizeMenuDetail({ ...base })).toEqual({
      ...base,
      description: null,
      ingredients: [],
      textures: [],
      photo: null,
      statusSince: null,
      statusReason: null,
      evidence: null,
      statusHistory: [],
    });
  });

  it('주간 값이 없는 검색 근거에는 빈 배열을 채운다', () => {
    const old: Partial<SearchEvidence> = search();
    delete old.weekly;
    const raw = { ...base, evidence: evidence({ search: old as SearchEvidence }) };
    expect(normalizeMenuDetail(raw).evidence?.search?.weekly).toEqual([]);
  });

  it('받은 값은 그대로 둔다', () => {
    const full = {
      ...base,
      description: '소개',
      ingredients: ['피스타치오'],
      textures: ['바삭'],
      photo: { url: '/api/public/menus/dujjonku/photo?v=abc', credit: '가게' },
      statusSince: '2026-12-02T16:00:00Z',
      statusReason: '사유',
      evidence: evidence(),
      statusHistory: [{ status: 'TRENDING' as const, changedAt: '2026-12-02T16:00:00Z', reason: null, firstPublic: true }],
    };
    expect(normalizeMenuDetail(full)).toEqual(full);
  });
});

describe('parseTagList', () => {
  it('쉼표로 나눠 다듬고 빈 항목과 중복을 버린다', () => {
    expect(parseTagList('피스타치오, 카다이프,,피스타치오')).toEqual({ ok: true, value: ['피스타치오', '카다이프'] });
  });

  it('빈 입력은 빈 배열', () => {
    expect(parseTagList('')).toEqual({ ok: true, value: [] });
  });

  it('5개까지 받고 6개는 거절한다', () => {
    expect(parseTagList('a,b,c,d,e').ok).toBe(true);
    expect(parseTagList('a,b,c,d,e,f')).toEqual({ ok: false, error: '최대 5개까지 적을 수 있습니다' });
  });

  it('항목은 20자까지 받고 21자는 거절한다', () => {
    expect(parseTagList('가'.repeat(20)).ok).toBe(true);
    expect(parseTagList('가'.repeat(21))).toEqual({ ok: false, error: '항목은 20자 이하여야 합니다' });
  });
});

describe('parseDescription', () => {
  it('앞뒤 공백을 지운다', () => {
    expect(parseDescription('  쫀득한 쿠키  ')).toEqual({ ok: true, value: '쫀득한 쿠키' });
  });

  it('공백만 있으면 빈 문자열(지움)', () => {
    expect(parseDescription('   ')).toEqual({ ok: true, value: '' });
  });

  it('80자까지 받고 81자는 거절한다', () => {
    expect(parseDescription(` ${'가'.repeat(80)} `).ok).toBe(true);
    expect(parseDescription('가'.repeat(81))).toEqual({ ok: false, error: '소개는 80자 이하여야 합니다' });
  });
});

describe('photoUploadError', () => {
  const MB2 = 2 * 1024 * 1024;

  it('2MB 파일과 40자 출처까지 받는다', () => {
    expect(photoUploadError(MB2, '가'.repeat(40))).toBeNull();
  });

  it('파일이 없으면 거절한다', () => {
    expect(photoUploadError(null, '가게')).toBe('사진 파일을 선택해 주세요');
  });

  it('2MB를 넘으면 거절한다', () => {
    expect(photoUploadError(MB2 + 1, '가게')).toBe('사진은 2MB 이하여야 합니다');
  });

  it('출처가 비었거나 41자면 거절한다', () => {
    expect(photoUploadError(1, '  ')).toBe('사진 출처는 1~40자로 적어 주세요');
    expect(photoUploadError(1, '가'.repeat(41))).toBe('사진 출처는 1~40자로 적어 주세요');
  });
});
