import type { ChangeField, ReportKind } from "./report";
import type { AdminStore, ReportGroup } from "./types";

const KIND_LABELS: Record<ReportKind, string> = {
  NEW_STORE: "신규 판매처",
  ENDED: "판매 종료",
  CHANGE: "정보 수정",
};
const CHANGE_FIELD_LABELS: Record<ChangeField, string> = {
  PRICE: "가격",
  DAYS: "판매 요일",
  RESERVATION: "예약 방식",
  OTHER: "기타",
};

export const reportKindLabel = (kind: ReportKind): string => KIND_LABELS[kind];
export const changeFieldLabel = (field: ChangeField): string =>
  CHANGE_FIELD_LABELS[field];

export function groupTitle(group: ReportGroup): string {
  if (group.storeId) return group.storeName ?? "";
  const area = group.areaName ? ` (${group.areaName})` : "";
  return `새 매장: ${group.storeName}${area}`;
}

export function reportersLine(group: ReportGroup): string {
  return `제보자 ${group.reporters}명 · ${group.count}건`;
}

// 제보 링크는 방문자가 적은 값이라 http(s)만 링크로 만든다.
export function safeLink(url: string | null): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

// 승인할 때 고를 수 있는 매장. 서버는 조사할 수 있는(개인 매장·체인 지점이고 영업 중) 매장만 받는다.
export function selectableStores(
  stores: AdminStore[],
  areaId: number | null,
): AdminStore[] {
  return stores.filter(
    (s) =>
      (s.storeType === "INDEPENDENT" || s.storeType === "CHAIN") &&
      s.status === "ACTIVE" &&
      (areaId === null || s.areaIds.includes(areaId)),
  );
}
