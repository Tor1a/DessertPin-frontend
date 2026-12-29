import { describe, expect, it } from 'vitest';
import { changeLabel, decisionErrorMessage, discoveryOriginLine, runNotice, slugHint } from './discovery';
import type { DiscoveryList, DiscoveryRun } from './types';

const run = (over: Partial<DiscoveryRun> = {}): DiscoveryRun => ({
  startedAt: '2026-12-22T05:40:00Z',
  finishedAt: '2026-12-22T05:41:00Z',
  postsFetched: 100,
  newPosts: 12,
  termsClassified: 7,
  collectStatus: 'OK',
  classifyStatus: 'OK',
  ...over,
});
const list = (over: Partial<DiscoveryList> = {}): DiscoveryList => ({
  running: false,
  minPosts: 8,
  lastRun: run(),
  items: [],
  ...over,
});

describe('runNotice', () => {
  const COUNTS = '새 글 12건, 분류한 단어 7개';
  it('실행 중이면 자동 갱신 안내', () => {
    expect(runNotice(list({ running: true }))).toBe('실행 중입니다. 끝나면 목록이 자동으로 바뀝니다.');
  });
  it('실행한 적이 없으면 안내', () => {
    expect(runNotice(list({ lastRun: null }))).toBe('아직 실행한 적이 없습니다.');
  });
  it('수집 상태별 문장', () => {
    const n = (s: DiscoveryRun['collectStatus']) => runNotice(list({ lastRun: run({ collectStatus: s }) }));
    expect(n('AUTH_FAILED')).toBe('네이버 API 키를 확인해 주세요. ' + COUNTS);
    expect(n('RATE_LIMITED')).toBe('네이버 호출 한도를 넘었습니다. ' + COUNTS);
    expect(n('FAILED')).toBe('네이버에서 글을 가져오지 못했습니다. ' + COUNTS);
    expect(n('SKIPPED')).toBe('네이버 API 키가 없어 글을 가져오지 않았습니다. ' + COUNTS);
  });
  it('분류 상태별 문장', () => {
    const n = (s: DiscoveryRun['classifyStatus']) => runNotice(list({ lastRun: run({ classifyStatus: s }) }));
    expect(n('FAILED')).toBe('분류기에 연결하지 못했습니다. 분류되지 않은 단어는 다음 실행에서 다시 시도합니다. ' + COUNTS);
    expect(n('SKIPPED')).toBe('분류기 주소가 설정되지 않았습니다. ' + COUNTS);
  });
  it('둘 다 정상이면 건수', () => {
    expect(runNotice(list())).toBe('새 글 12건, 분류한 단어 7개');
  });
  it('수집과 분류 문제가 함께 있으면 공백으로 잇는다', () => {
    expect(runNotice(list({ lastRun: run({ collectStatus: 'AUTH_FAILED', classifyStatus: 'SKIPPED' }) }))).toBe(
      '네이버 API 키를 확인해 주세요. 분류기 주소가 설정되지 않았습니다. ' + COUNTS,
    );
  });
});

describe('changeLabel', () => {
  it('이전이 0이면 새로 등장', () => expect(changeLabel(5, 0)).toBe('새로 등장'));
  it('늘면 +차이', () => expect(changeLabel(12, 8)).toBe('+4'));
  it('같으면 변화 없음', () => expect(changeLabel(8, 8)).toBe('변화 없음'));
  it('줄면 -차이', () => expect(changeLabel(5, 9)).toBe('-4'));
});

describe('slugHint', () => {
  it('한글 이름은 빈 문자열', () => {
    expect(slugHint('두바이쫀득쿠키')).toBe('');
    expect(slugHint('Dubai 쿠키')).toBe('');
  });
  it('영문·숫자는 소문자와 하이픈', () => {
    expect(slugHint('Dubai Cookie')).toBe('dubai-cookie');
    expect(slugHint('  Basque  Cheesecake 2 ')).toBe('basque-cheesecake-2');
  });
});

describe('decisionErrorMessage', () => {
  it('코드별 문장', () => {
    expect(decisionErrorMessage('DISCOVERY_ALREADY_DECIDED')).toBe('이미 처리된 후보입니다. 새로고침해 주세요.');
    expect(decisionErrorMessage('DISCOVERY_NOT_FOUND')).toBe('후보를 찾을 수 없습니다.');
    expect(decisionErrorMessage('DISCOVERY_ALREADY_RUNNING')).toBe('이미 실행 중입니다.');
  });
  it('그 밖은 기본 문장', () => {
    expect(decisionErrorMessage('X')).toBe('처리하지 못했습니다.');
    expect(decisionErrorMessage(undefined)).toBe('처리하지 못했습니다.');
  });
});

describe('discoveryOriginLine', () => {
  const origin = { term: '두바이쿠키', firstSeenDate: '2026-12-05', postCount: 12 };

  it('단어·글 수·처음 발견일·처리 종류', () => {
    expect(discoveryOriginLine({ ...origin, decision: 'MERGED' })).toBe(
      "블로그 '두바이쿠키' 글 12건 · 12월 5일 처음 발견 · 병합",
    );
  });
  it('처리 종류별 한글 이름', () => {
    expect(discoveryOriginLine({ ...origin, decision: 'PENDING' })).toMatch(/ · 처리 대기$/);
    expect(discoveryOriginLine({ ...origin, decision: 'REGISTERED' })).toMatch(/ · 등록$/);
    expect(discoveryOriginLine({ ...origin, decision: 'DISMISSED' })).toMatch(/ · 무시$/);
  });
});
