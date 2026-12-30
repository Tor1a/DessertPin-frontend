// mine은 관심 상권 순서, others는 원래 순서다. 관심 상권이 없으면 전부 others다.
export function splitArrivalsByFavorites<T extends { areaSlug: string }>(arrivals: T[], favAreaSlugs: string[]): { mine: T[]; others: T[] } {
  const mine = favAreaSlugs.flatMap((slug) => arrivals.filter((a) => a.areaSlug === slug));
  return { mine, others: arrivals.filter((a) => !favAreaSlugs.includes(a.areaSlug)) };
}

// 섹션에 보일 카드. 관심 상권의 카드만 관심 순서로 보이고 다른 동네 카드는 보이지 않는다.
// 관심 상권이 없으면 카드 없이 섹션을 남겨 상권 저장을 안내하고, 보일 카드도 새 판매처 줄도 없으면 null이다.
export function newsView<T extends { areaSlug: string }>(arrivals: T[], favAreaSlugs: string[], headline: string | null) {
  if (favAreaSlugs.length === 0) return arrivals.length > 0 || headline ? { cards: [] as T[] } : null;
  const { mine } = splitArrivalsByFavorites(arrivals, favAreaSlugs);
  if (mine.length === 0 && !headline) return null;
  return { cards: mine };
}
