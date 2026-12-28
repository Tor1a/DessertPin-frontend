import { monthDay } from './publicFormat';
import type { ChainMatchType, ChainNote } from './types';

export const CHAIN_MATCH_LABELS: Record<ChainMatchType, string> = {
  SAME: '동일 제품',
  SIMILAR: '유사 제품',
};

export const CHAIN_BRAND_MAX = 40;
export const CHAIN_PRODUCT_MAX = 60;

const SOURCE_URL = /^https?:\/\/\S+$/;

export type ChainForm = {
  brandName: string;
  productName: string;
  matchType: ChainMatchType;
  checkedOn: string;
  sourceUrl: string;
};

// 예전 기록은 제품명이 없어, 동일·유사를 말하지 않고 브랜드만 알린다.
export function chainNoteLine(note: ChainNote): string {
  const checked = `${monthDay(note.checkedOn)} 확인`;
  return note.productName
    ? `${note.brandName} '${note.productName}' · ${CHAIN_MATCH_LABELS[note.matchType]} · ${checked}`
    : `${note.brandName}에서도 판매 · ${checked}`;
}

export function trimChainForm(form: ChainForm): ChainForm {
  return {
    ...form,
    brandName: form.brandName.trim(),
    productName: form.productName.trim(),
    sourceUrl: form.sourceUrl.trim(),
  };
}

// 확인일이 미래인지는 서버가 판단한다.
export function validateChainForm(form: ChainForm): string | null {
  const { brandName, productName, checkedOn, sourceUrl } = trimChainForm(form);
  if (brandName.length < 1 || brandName.length > CHAIN_BRAND_MAX) {
    return `브랜드는 1~${CHAIN_BRAND_MAX}자로 적어 주세요`;
  }
  if (productName.length < 1 || productName.length > CHAIN_PRODUCT_MAX) {
    return `제품명은 1~${CHAIN_PRODUCT_MAX}자로 적어 주세요`;
  }
  if (!checkedOn) {
    return '확인일을 선택해 주세요';
  }
  return SOURCE_URL.test(sourceUrl) ? null : '출처는 http:// 또는 https://로 시작하는 주소를 적어 주세요';
}
