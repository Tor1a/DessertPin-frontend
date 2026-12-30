import { describe, expect, it } from 'vitest';
import { blogRecheckErrorLine, blogRecheckLine, dueLabel, emptySurveyTitle, isDueNow, nearPromotionLine, parseDueParam, noStoreViewLine, recheckBadge, recheckLine, risingUnsurveyedLine, surveyCountsLabel, todoBadges, verifiedSourceLabel } from './opsFormat';

const now = '2026-12-28T12:00:00Z';
const checked = '2026-12-01T00:00:00Z';
const HOUR = 60 * 60 * 1000;
const fromNow = (hours: number) => new Date(Date.parse(now) + hours * HOUR).toISOString();

describe('dueLabel', () => {
  it('조사한 적이 없으면 미조사', () => {
    expect(dueLabel(null, null, now)).toBe('미조사');
  });

  it('하루 이상 지났으면 지난 날수를 내림한다', () => {
    expect(dueLabel(checked, fromNow(-(8 * 24 + 1)), now)).toBe('8일 지남');
    expect(dueLabel(checked, fromNow(-24), now)).toBe('1일 지남');
  });

  it('하루 이상 남았으면 남은 날수를 내림한다', () => {
    expect(dueLabel(checked, fromNow(2 * 24 + 5), now)).toBe('2일 남음');
    expect(dueLabel(checked, fromNow(24), now)).toBe('1일 남음');
  });

  it('차이가 24시간 미만이면 지났든 남았든 오늘까지', () => {
    expect(dueLabel(checked, fromNow(-23), now)).toBe('오늘까지');
    expect(dueLabel(checked, now, now)).toBe('오늘까지');
    expect(dueLabel(checked, fromNow(3), now)).toBe('오늘까지');
  });
});

describe('isDueNow', () => {
  it('기한이 지났거나 정기 조사를 한 적이 없으면 강조한다', () => {
    expect(isDueNow(dueLabel(checked, fromNow(-48), now))).toBe(true);
    expect(isDueNow(dueLabel(null, null, now))).toBe(true);
  });

  it('남았거나 오늘까지면 강조하지 않는다', () => {
    expect(isDueNow(dueLabel(checked, fromNow(48), now))).toBe(false);
    expect(isDueNow(dueLabel(checked, now, now))).toBe(false);
  });
});

describe('emptySurveyTitle', () => {
  it('매장이 없으면 할 일 필터에 맞는 문구', () => {
    expect(emptySurveyTitle(0, true)).toBe('할 일이 없어요');
    expect(emptySurveyTitle(0, false)).toBe('조사 대상 매장이 없어요');
  });

  it('매장이 있으면 없음', () => {
    expect(emptySurveyTitle(1, true)).toBeNull();
    expect(emptySurveyTitle(1, false)).toBeNull();
  });
});

describe('surveyCountsLabel', () => {
  const counts = { unchecked: 1, overdue: 2, total: 9, todo: 3 };

  it('전체 보기는 미조사·기한 지남·전체 수를 적는다', () => {
    expect(surveyCountsLabel(counts, false)).toBe('미조사 1 · 기한 지남 2 · 전체 9');
  });

  it('할 일 보기는 할 일과 전체 수를 적는다', () => {
    expect(surveyCountsLabel(counts, true)).toBe('할 일 3 · 전체 9');
  });
});

describe('todoBadges', () => {
  it('자동 숨김과 자주 확인을 순서대로 적는다', () => {
    expect(todoBadges(['AUTO_HIDDEN', 'FREQUENT'])).toEqual(['자동 숨김', '자주 확인']);
    expect(todoBadges([])).toEqual([]);
  });

  it('제보 재확인 문구가 이미 보이면 REPORT는 뺀다', () => {
    expect(todoBadges(['AUTO_HIDDEN', 'REPORT'], '제보 재확인: 버터떡')).toEqual(['자동 숨김']);
  });

  it('제보 재확인 문구가 없으면 REPORT를 제보로 적는다', () => {
    expect(todoBadges(['AUTO_HIDDEN', 'REPORT', 'FREQUENT'], null)).toEqual(['자동 숨김', '제보', '자주 확인']);
  });
});

describe('verifiedSourceLabel', () => {
  const at = '2026-12-30T01:00:00Z';

  it('자동 확인이면 며칠 전인지 적는다', () => {
    expect(verifiedSourceLabel('AUTO', '2026-12-27T01:00:00Z', at)).toBe('블로그 자동 확인 · 3일 전');
  });

  it('날수는 한국 날짜 차이로 센다', () => {
    // 12-29 23:30 KST와 12-30 00:30 KST. 한 시간 차이지만 날짜는 하루 다르다.
    expect(verifiedSourceLabel('AUTO', '2026-12-29T14:30:00Z', '2026-12-29T15:30:00Z')).toBe('블로그 자동 확인 · 1일 전');
    expect(verifiedSourceLabel('AUTO', '2026-12-29T15:30:00Z', at)).toBe('블로그 자동 확인 · 오늘');
  });

  it('수동 확인이거나 확인한 적이 없으면 없음', () => {
    expect(verifiedSourceLabel('MANUAL', '2026-12-27T01:00:00Z', at)).toBeNull();
    expect(verifiedSourceLabel(null, null, at)).toBeNull();
    expect(verifiedSourceLabel('AUTO', null, at)).toBeNull();
  });
});

describe('parseDueParam', () => {
  it("'0'일 때만 끈다", () => {
    expect(parseDueParam('0')).toBe(false);
    expect(parseDueParam(null)).toBe(true);
    expect(parseDueParam('1')).toBe(true);
  });
});

describe('noStoreViewLine', () => {
  it('상권과 메뉴, 요청 방문자 수, 조회 방문자 수를 한 줄로 적는다', () => {
    expect(
      noStoreViewLine({ areaSlug: 'yeonnam', areaName: '연남동', menuSlug: 'butter-tteok', menuName: '버터떡', views: 9, visitors: 5, requesters: 3 }),
    ).toBe('연남동 · 버터떡 — 요청 3명 · 조회 5명');
  });
});

describe('nearPromotionLine', () => {
  it('메뉴와 근거 현황, 가장 빠른 만료 날짜를 한 줄로 적는다', () => {
    expect(
      nearPromotionLine({
        id: 1,
        name: '두바이 쿠키',
        progress: {
          types: [
            { type: 'SUPPLY', counted: 1, required: 2, qualified: false, earliestExpiry: '2027-01-20T00:00:00Z' },
            { type: 'EXTERNAL_DEMAND', counted: 1, required: 1, qualified: true, earliestExpiry: '2027-01-04T16:00:00Z' },
            { type: 'INTERNAL_DEMAND', counted: 0, required: 1, qualified: false, earliestExpiry: null },
            { type: 'OBSERVATION', counted: 0, required: 2, qualified: false, earliestExpiry: null },
          ],
          typesNeeded: 1,
          promotable: false,
        },
        earliestExpiry: '2027-01-04T16:00:00Z',
      }),
    ).toBe('두바이 쿠키 — 공급 1/2곳 · 외부 수요 ✓ · 관찰 0/2곳 · 내부 수요 — · 1월 5일 만료');
  });
});

describe('risingUnsurveyedLine', () => {
  const menu = { id: 1, name: '버터떡', fetchedAt: '2026-12-26T00:00:00Z' };

  it('검색 배수를 소수 첫째 자리까지 적는다', () => {
    expect(risingUnsurveyedLine({ ...menu, riseRatio: 2.43 })).toBe('버터떡 · 검색 2.4배');
    expect(risingUnsurveyedLine({ ...menu, riseRatio: 3 })).toBe('버터떡 · 검색 3.0배');
  });

  it('배수가 없으면 검색 급상승', () => {
    expect(risingUnsurveyedLine({ ...menu, riseRatio: null })).toBe('버터떡 · 검색 급상승');
  });
});

describe('recheckLine', () => {
  const recheck = { storeName: '성수당', menuName: '버터떡' };

  it('매장, 메뉴, 제보 종류를 한 줄로 적는다', () => {
    expect(recheckLine({ ...recheck, kind: 'NEW_STORE' })).toBe('성수당 · 버터떡 · 신규 판매처 제보');
    expect(recheckLine({ ...recheck, kind: 'ENDED' })).toBe('성수당 · 버터떡 · 판매 종료 제보');
    expect(recheckLine({ storeName: '확인가게', menuName: '버터떡', kind: 'CHANGE' })).toBe('확인가게 · 버터떡 · 정보 수정 제보');
  });
});

describe('recheckBadge', () => {
  it('정보 수정 재확인은 메뉴 옆에 종류를 적는다', () => {
    expect(
      recheckBadge([
        { menuName: '버터떡', kind: 'CHANGE' },
        { menuName: '소금빵', kind: 'ENDED' },
      ]),
    ).toBe('제보 재확인: 버터떡(정보 수정), 소금빵');
  });

  it('재확인할 메뉴 이름을 순서대로 적는다', () => {
    expect(recheckBadge([{ menuName: '버터떡' }, { menuName: '소금빵' }])).toBe('제보 재확인: 버터떡, 소금빵');
  });

  it('같은 메뉴는 한 번만 적는다', () => {
    expect(recheckBadge([{ menuName: '버터떡' }, { menuName: '버터떡' }])).toBe('제보 재확인: 버터떡');
  });

  it('재확인이 없거나 응답에 필드가 없으면 없음', () => {
    expect(recheckBadge([])).toBeNull();
    expect(recheckBadge(undefined)).toBeNull();
  });
});

describe('blogRecheckLine', () => {
  it('확인, 숨김, 다시 보임, 검색 수를 한 줄로 적는다', () => {
    expect(
      blogRecheckLine({
        startedAt: '2026-12-29T21:40:00Z',
        finishedAt: '2026-12-29T21:42:00Z',
        attempted: 14,
        verified: 9,
        hidden: 2,
        revived: 1,
        searches: 14,
        dailyLimit: 500,
        quotaHit: false,
        error: null,
        running: false,
      }),
    ).toBe('확인 9 · 숨김 2 · 다시 보임 1 · 검색 14/500');
  });
});

describe('blogRecheckErrorLine', () => {
  it('아는 코드는 문구로 바꾼다', () => {
    expect(blogRecheckErrorLine('NAVER_KEY_MISSING')).toBe('네이버 API 키가 없어요');
    expect(blogRecheckErrorLine('AUTH_FAILED')).toBe('네이버 API 인증에 실패했어요');
    expect(blogRecheckErrorLine('TOO_MANY_ERRORS')).toBe('검색 오류가 이어져 멈췄어요');
  });

  it('모르는 코드는 그대로 보이고, 오류가 없으면 없음', () => {
    expect(blogRecheckErrorLine('IllegalStateException')).toBe('실행 오류: IllegalStateException');
    expect(blogRecheckErrorLine(null)).toBeNull();
  });
});
