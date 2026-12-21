import type { CheckResult, PurchaseMode, SourceType, SurveyListing } from './types';

export type DraftEntry = {
  result: CheckResult;
  sourceType?: SourceType;
  sourceUrl?: string;
  sourcePublishedOn?: string; // YYYY-MM-DD (한국 날짜)
  purchaseMode?: PurchaseMode;
  saleNote?: string;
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

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// 백엔드 규칙: 새 판매처를 만들거나 종료한 판매처를 되살리는 FOUND만 근거가 필요하다.
export function needsEvidence(listing: SurveyListing | undefined, result: CheckResult): boolean {
  return result === 'FOUND' && (listing === undefined || !listing.active);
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
    if (d.sourceType !== 'PUBLIC_POST') {
      entries.push({ menuId, result: d.result, sourceType: d.sourceType, ...condition });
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

export type SaveResponse = { alreadyRecorded: boolean; recorded: number };

// 같은 조사 번호로 다시 보내면 서버는 앞서 저장한 내용을 두고 새 내용은 버린다.
export function saveNotice(response: SaveResponse | undefined): string | null {
  return response?.alreadyRecorded
    ? '이전에 보낸 조사가 이미 저장되어 있어 이번 내용은 반영되지 않았습니다. 표에서 결과를 확인하세요.'
    : null;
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
