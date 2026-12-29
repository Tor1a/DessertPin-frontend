import { kstDay } from './publicFormat';
import type { PurchaseMode } from './types';

const REPORTS_PATH = '/api/public/reports';
// 서버(ReportRequest)의 TEXT·LINK와 같은 규칙이다.
const HIDDEN_CHAR = /[\p{Cc}\p{Cf}]/u;
const LINK = /^https?:\/\/[^\p{Z}\p{Cc}\p{Cf}/?#][^\p{Z}\p{Cc}\p{Cf}]*$/iu;
const SEEN_ON_DAYS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;
const INVALID = '입력한 내용을 확인해 주세요.';
const RETRY = '잠시 후 다시 시도해 주세요.';

export type ReportKind = 'NEW_STORE' | 'ENDED' | 'CHANGE';
export type ChangeField = 'PRICE' | 'DAYS' | 'RESERVATION' | 'OTHER';

// 판매처 카드의 "정보가 달라졌나요?" 선택지. 판매 종료만 ENDED 제보이고 나머지는 CHANGE의 항목이다.
export type ChangeChoice = 'ENDED' | ChangeField;
export const CHANGE_CHOICES: [ChangeChoice, string][] = [
  ['ENDED', '판매가 끝났어요'],
  ['PRICE', '가격이 달라요'],
  ['DAYS', '판매 요일이 달라요'],
  ['RESERVATION', '예약 방식이 달라요'],
  ['OTHER', '기타'],
];

export type ReportBody = {
  visitorId: string;
  kind: ReportKind;
  menuSlug: string;
  changeField?: ChangeField;
  storeId?: string;
  storeName?: string;
  areaSlug?: string;
  storeLink?: string;
  seenOn?: string;
  evidenceUrl?: string;
  purchaseMode?: PurchaseMode;
  note?: string;
};

export type ReportInput = {
  kind: ReportKind;
  visitorId: string;
  menuSlug: string;
  // 목록에 없는 매장이면 null이고 storeName과 areaSlug를 쓴다.
  storeId: string | null;
  // CHANGE에서만 쓴다.
  changeField?: ChangeField;
  storeName?: string;
  areaSlug?: string;
  storeLink?: string;
  seenOn?: string;
  evidenceUrl?: string;
  purchaseMode?: PurchaseMode | '';
  note?: string;
  now: string;
};

export function seenOnRange(now: string): { min: string; max: string } {
  const max = kstDay(now);
  const min = new Date(Date.parse(max) - SEEN_ON_DAYS * DAY_MS).toISOString().slice(0, 10);
  return { min, max };
}

// Date.parse는 11월 31일 같은 날짜를 다음 달로 넘겨 받아들인다. 되돌려 비교해 거른다.
function isSeenOn(day: string, now: string): boolean {
  const time = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== day) {
    return false;
  }
  const { min, max } = seenOnRange(now);
  return day >= min && day <= max;
}

const fits = (value: string, max: number) => value.length <= max && !HIDDEN_CHAR.test(value);
const isLink = (value: string, max: number) => fits(value, max) && LINK.test(value);

// 서버와 같은 규칙으로 먼저 거른다. 매장·메뉴의 공개 여부는 서버만 안다.
export function buildReport(input: ReportInput): { ok: true; body: ReportBody } | { ok: false; error: string } {
  const invalid = { ok: false, error: INVALID } as const;
  const { kind, visitorId, menuSlug, storeId } = input;
  if (!visitorId || !menuSlug) {
    return invalid;
  }
  const body: ReportBody = { visitorId, kind, menuSlug };

  if (kind === 'ENDED') {
    return storeId ? { ok: true, body: { ...body, storeId } } : invalid;
  }

  if (kind === 'CHANGE') {
    if (!storeId || !input.changeField) {
      return invalid;
    }
    body.storeId = storeId;
    body.changeField = input.changeField;
  } else if (storeId) {
    body.storeId = storeId;
  } else {
    const storeName = input.storeName?.trim() ?? '';
    const storeLink = input.storeLink?.trim() ?? '';
    if (!storeName || !fits(storeName, 50) || !input.areaSlug || (storeLink && !isLink(storeLink, 300))) {
      return invalid;
    }
    body.storeName = storeName;
    body.areaSlug = input.areaSlug;
    if (storeLink) body.storeLink = storeLink;
  }

  const evidenceUrl = input.evidenceUrl?.trim() ?? '';
  const note = input.note?.trim() ?? '';
  if (
    (input.seenOn && !isSeenOn(input.seenOn, input.now)) ||
    (evidenceUrl && !isLink(evidenceUrl, 500)) ||
    !fits(note, 200)
  ) {
    return invalid;
  }
  if (input.seenOn) body.seenOn = input.seenOn;
  if (evidenceUrl) body.evidenceUrl = evidenceUrl;
  if (input.purchaseMode) body.purchaseMode = input.purchaseMode;
  if (note) body.note = note;
  return { ok: true, body };
}

export function buildChoiceReport(
  choice: ChangeChoice,
  input: Omit<ReportInput, 'kind' | 'changeField'>,
): ReturnType<typeof buildReport> {
  return choice === 'ENDED'
    ? buildReport({ ...input, kind: 'ENDED' })
    : buildReport({ ...input, kind: 'CHANGE', changeField: choice });
}

// 서버는 저장하지 않은 제보에도 204를 준다.
export function reportResultMessage(status: number | 'network'): string {
  if (status === 204) return '제보해 주셔서 고마워요. 확인 후 반영할게요.';
  if (status === 400) return INVALID;
  return RETRY;
}

export async function sendReport(body: ReportBody): Promise<number | 'network'> {
  try {
    const res = await fetch(REPORTS_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.status;
  } catch {
    return 'network';
  }
}

// 판매처 카드 제보의 입력 형식은 buildReport가 먼저 거른다. 서버의 400은 화면이 낡아 이미 공개 판매처가 아닌 경우라
// 고칠 입력이 없으므로 접수한 것으로 본다.
export async function sendChoiceReport(body: ReportBody): Promise<number | 'network'> {
  const status = await sendReport(body);
  return status === 400 ? 204 : status;
}
