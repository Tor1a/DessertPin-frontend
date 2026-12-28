import type { AreaCoverage } from './types';

export function coverageLine(a: AreaCoverage): string {
  return `${a.areaName} · ${a.total}곳: 공개 판매 ${a.listed} · 미공개 ${a.notPublic} · 판매 종료 ${a.ended} · 못 찾음 ${a.notFound} · 미조사 ${a.unchecked}`;
}
