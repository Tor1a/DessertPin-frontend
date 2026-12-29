import type { HomeData } from './types';

// mine은 관심 상권 순서, others는 원래 순서다. 관심 상권이 없으면 전부 others다.
export function splitArrivalsByFavorites<T extends { areaSlug: string }>(arrivals: T[], favAreaSlugs: string[]): { mine: T[]; others: T[] } {
  const mine = favAreaSlugs.flatMap((slug) => arrivals.filter((a) => a.areaSlug === slug));
  return { mine, others: arrivals.filter((a) => !favAreaSlugs.includes(a.areaSlug)) };
}

export function isHomeEmpty({ newlyTrending, arrivals, tracking }: HomeData): boolean {
  return newlyTrending.length === 0 && arrivals.length === 0 && tracking.length === 0;
}

export function moreButtonLabel(count: number): string {
  return `다른 동네 ${count}곳 더 보기`;
}
