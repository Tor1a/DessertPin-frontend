import { monthDay } from './publicFormat';
import type { CheckResult, PurchaseMode, SourceType, SurveyListing } from './types';

export type DraftEntry = {
  result: CheckResult;
  sourceType?: SourceType;
  sourceUrl?: string;
  sourcePublishedOn?: string; // YYYY-MM-DD (한국 날짜)
  purchaseMode?: PurchaseMode;
  saleNote?: string;
  newLaunch?: boolean;
};
export type Draft = Record<number, DraftEntry>; // menuId → 판정

export const RESULT_LABELS: Record<CheckResult, string> = {
  FOUND: '판매 확인',
  NOT_FOUND: '근거 미발견',
  ENDED: '판매 종료 확인',
  INCONCLUSIVE: '판단 불가',
};

export const SOURCE_LABELS: Record<SourceType, string> = {
  PUBLIC_POST: '공개 게시물',
  OWNER_SUBMISSION: '업주 제보',
  VISIT: '방문 확인',
};

export const PURCHASE_MODE_LABELS: Record<PurchaseMode, string> = {
  UNKNOWN: '확인 안 됨',
  WALK_IN: '방문 구매',
  RESERVATION: '예약 전용',
  DELIVERY_ONLY: '택배 전용',
};

const SALE_NOTE_MAX = 500;

// [판매 확인]을 누를 때의 초안: 현재 값을 미리 채운다.
export function foundEntry(listing: SurveyListing | undefined): DraftEntry {
  return { result: 'FOUND', purchaseMode: listing?.purchaseMode ?? 'UNKNOWN', saleNote: listing?.saleNote ?? '' };
}

// 고른 결과를 다시 누르면 해제한다. 판매 확인이 아닌 결과로 바꾸면 근거와 신규 출시 표시는 남기지 않는다.
export function toggleResult(
  draft: Draft,
  menuId: number,
  result: CheckResult,
  listing: SurveyListing | undefined,
): Draft {
  const next = { ...draft };
  const entry = draft[menuId];
  if (entry?.result === result) {
    delete next[menuId];
  } else if (result === 'FOUND') {
    next[menuId] = { ...entry, ...foundEntry(listing) };
  } else {
    const changed: DraftEntry = { ...entry, result };
    delete changed.sourceType;
    delete changed.sourceUrl;
    delete changed.sourcePublishedOn;
    delete changed.newLaunch;
    next[menuId] = changed;
  }
  return next;
}

export function entryProgress(menuCount: number, draft: Draft): string {
  return `${menuCount}개 메뉴 중 ${Object.keys(draft).length}개 입력 · 전부 입력하면 정기 조사로 기록돼요`;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// 백엔드 규칙: 새 판매처를 만들거나 종료한 판매처를 되살리는 FOUND만 근거가 필요하다.
export function needsEvidence(listing: SurveyListing | undefined, result: CheckResult): boolean {
  return result === 'FOUND' && (listing === undefined || !listing.active);
}

// 백엔드 규칙: 그 매장 × 메뉴의 첫 판매처를 만드는 FOUND만 신규 출시로 표시할 수 있다. 그 밖에 보내면 조사 전체가 거부된다.
export function canMarkNewLaunch(listing: SurveyListing | undefined, result: CheckResult): boolean {
  return result === 'FOUND' && listing === undefined;
}

export function buildSubmission(
  sessionId: string,
  draft: Draft,
  listings: SurveyListing[],
): { ok: true; body: { sessionId: string; entries: object[] } } | { ok: false; message: string } {
  const picked = Object.entries(draft);
  if (picked.length === 0) return { ok: false, message: '판정을 하나 이상 고르세요' };

  const entries: object[] = [];
  for (const [key, d] of picked) {
    const menuId = Number(key);
    const listing = listings.find((l) => l.menuId === menuId);
    let condition: { purchaseMode: PurchaseMode; saleNote: string } | object = {};
    if (d.result === 'FOUND') {
      const saleNote = (d.saleNote ?? '').trim();
      if (saleNote.length > SALE_NOTE_MAX) return { ok: false, message: '판매 조건은 500자 이하여야 합니다' };
      condition = { purchaseMode: d.purchaseMode ?? 'UNKNOWN', saleNote };
    }
    if (!needsEvidence(listing, d.result)) {
      entries.push({ menuId, result: d.result, ...condition });
      continue;
    }
    if (!d.sourceType) return { ok: false, message: '새 판매처는 근거 종류를 골라야 합니다' };
    // 판매처를 되살리는 판정에 체크가 남아 있으면 버린다.
    const launch = canMarkNewLaunch(listing, d.result) && d.newLaunch ? { newLaunch: true } : {};
    if (d.sourceType !== 'PUBLIC_POST') {
      entries.push({ menuId, result: d.result, sourceType: d.sourceType, ...condition, ...launch });
      continue;
    }
    const url = d.sourceUrl?.trim();
    const on = d.sourcePublishedOn?.trim();
    if (!url || !on || !DATE_ONLY.test(on)) {
      return { ok: false, message: '공개 게시물은 링크와 게시일이 필요합니다' };
    }
    if (!/^https?:\/\//i.test(url)) {
      return { ok: false, message: '링크는 http:// 또는 https://로 시작해야 합니다' };
    }
    entries.push({
      menuId,
      result: d.result,
      sourceType: d.sourceType,
      sourceUrl: url,
      sourcePublishedAt: `${on}T00:00:00+09:00`,
      ...condition,
      ...launch,
    });
  }
  return { ok: true, body: { sessionId, entries } };
}

const KST_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function kstDayNumber(date: Date): number {
  return Math.floor(Date.parse(`${KST_DAY.format(date)}T00:00:00Z`) / 86_400_000);
}

export function checkedLabel(iso: string | null, now: Date): string {
  if (!iso) return '미조사';
  const checked = new Date(iso);
  if (Number.isNaN(checked.getTime())) return '미조사';
  const days = kstDayNumber(now) - kstDayNumber(checked);
  if (days <= 0) return '오늘';
  if (days === 1) return '어제';
  return `${days}일 전`;
}

export type SaveResponse = {
  alreadyRecorded: boolean;
  recorded: number;
  supplySignals: number;
  fullSurvey: boolean;
};

// 같은 조사 번호로 다시 보내면 서버는 앞서 저장한 내용을 두고 새 내용은 버린다.
export function saveNotice(response: SaveResponse | undefined): string | null {
  if (!response) return null;
  if (response.alreadyRecorded) {
    return '이전에 보낸 조사가 이미 저장되어 있어 이번 내용은 반영되지 않았습니다. 표에서 결과를 확인하세요.';
  }
  const notices: string[] = [];
  if (response.supplySignals >= 1) notices.push(`공급 신호 ${response.supplySignals}건을 기록했습니다.`);
  if (!response.fullSurvey) notices.push('일부 메뉴만 확인했어요. 정기 조사 기한은 그대로예요.');
  return notices.join(' ') || null;
}

// 최근 정기 조사보다 나중에 한 부분 확인만 알린다.
export function partialCheckLabel(lastCheckedAt: string | null, lastPartialCheckedAt: string | null): string | null {
  if (!lastPartialCheckedAt) return null;
  if (lastCheckedAt && Date.parse(lastPartialCheckedAt) <= Date.parse(lastCheckedAt)) return null;
  return `부분 확인 ${monthDay(lastPartialCheckedAt)}`;
}

export function hideAction(listing: SurveyListing): 'HIDE' | 'UNHIDE' {
  return listing.hiddenReason !== null ? 'UNHIDE' : 'HIDE';
}

export function listingLabel(listing: SurveyListing): string {
  const parts: string[] = [];
  if (!listing.active) parts.push('판매 종료');
  if (listing.hiddenReason === 'STALE') parts.push('숨김(근거 미발견)');
  if (listing.hiddenReason === 'ADMIN') parts.push('숨김(운영자)');
  return parts.join(', ');
}

// 확인되지 않은 구매 방식은 보여주지 않는다.
export function conditionLabel(listing: SurveyListing): string {
  const parts: string[] = [];
  if (listing.purchaseMode !== 'UNKNOWN') parts.push(PURCHASE_MODE_LABELS[listing.purchaseMode]);
  if (listing.saleNote) parts.push(listing.saleNote);
  return parts.join(' · ');
}
