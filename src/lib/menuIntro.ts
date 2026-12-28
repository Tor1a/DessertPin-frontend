import { monthDay } from './publicFormat';
import type { MenuEvidence, PublicMenu, PublicMenuDetail, SearchEvidence } from './types';

const MIN_SHOWN_RATIO = 1.1;
const MAX_TAGS = 5;
const MAX_TAG_LENGTH = 20;

// 감소하거나 거의 그대로인 수치는 유행의 이유가 아니라서 적지 않는다.
export function searchEvidenceLine(s: SearchEvidence | null): string | null {
  if (!s) {
    return null;
  }
  const recent = `최근 7일(${monthDay(s.recentFrom)}~${monthDay(s.recentTo)})`;
  if (s.riseRatio === null) {
    return s.recentAvg > 0
      ? `네이버 검색 관심도: 직전 28일에는 검색이 거의 없다가 ${recent}에 검색되기 시작했어요`
      : null;
  }
  const ratio = Math.round(s.riseRatio * 10) / 10;
  return ratio >= MIN_SHOWN_RATIO
    ? `네이버 검색 관심도가 ${recent} 평균이 직전 28일보다 ${ratio.toFixed(1)}배예요`
    : null;
}

export function newLaunchLine(e: MenuEvidence | null): string | null {
  if (!e || e.newLaunchStoreCount < 1) {
    return null;
  }
  return `최근 ${e.newLaunchWindowDays}일 안에 새로 출시를 확인한 개인 매장 ${e.newLaunchStoreCount}곳`;
}

export function evidenceLines(e: MenuEvidence | null): string[] {
  return [searchEvidenceLine(e?.search ?? null), newLaunchLine(e)].filter((line) => line !== null);
}

export function statusSinceLabel(statusSince: string | null, statusReason: string | null): string | null {
  if (!statusSince) {
    return null;
  }
  const since = `${monthDay(statusSince)}부터`;
  return statusReason ? `${since} · ${statusReason}` : since;
}

// 예전 백엔드 응답에는 소개 칸이 없다.
export function normalizeMenuDetail(raw: Partial<PublicMenuDetail> & PublicMenu): PublicMenuDetail {
  return {
    ...raw,
    description: raw.description ?? null,
    ingredients: raw.ingredients ?? [],
    textures: raw.textures ?? [],
    photo: raw.photo ?? null,
    statusSince: raw.statusSince ?? null,
    statusReason: raw.statusReason ?? null,
    evidence: raw.evidence ?? null,
  };
}

export function parseTagList(input: string): { ok: true; value: string[] } | { ok: false; error: string } {
  const value = [...new Set(input.split(',').map((item) => item.trim()).filter(Boolean))];
  if (value.length > MAX_TAGS) {
    return { ok: false, error: `최대 ${MAX_TAGS}개까지 적을 수 있습니다` };
  }
  if (value.some((item) => item.length > MAX_TAG_LENGTH)) {
    return { ok: false, error: `항목은 ${MAX_TAG_LENGTH}자 이하여야 합니다` };
  }
  return { ok: true, value };
}
