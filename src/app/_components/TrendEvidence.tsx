import SearchTrendChart from "@/app/_components/SearchTrendChart";
import { evidenceLines, searchEvidenceLine } from "@/lib/menuIntro";
import { trendBars } from "@/lib/trendChart";
import type { MenuEvidence } from "@/lib/types";

export default function TrendEvidence({ evidence }: { evidence: MenuEvidence | null }) {
  const lines = evidenceLines(evidence);
  const bars = trendBars(evidence?.search ?? null);
  if (lines.length === 0 && !bars) {
    return null;
  }
  return (
    <section aria-labelledby="trend-evidence" className="mt-6">
      <div className="rounded-card border border-line bg-surface p-4 shadow-card lg:p-5">
        <h2 id="trend-evidence" className="text-heading font-bold text-ink">
          {lines.length > 0 ? "왜 유행일까요?" : "검색 관심도 추이"}
        </h2>
        {lines.length > 0 && (
          <ul className="mt-2 space-y-1.5 text-body text-ink-2 tabular-nums">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        {bars && <SearchTrendChart bars={bars} />}
      </div>
      {(bars !== null || searchEvidenceLine(evidence?.search ?? null) !== null) && (
        <p className="mt-2 text-caption text-ink-3">검색 관심도는 네이버 검색량의 상대 지수예요. 실제 판매량이 아니에요.</p>
      )}
    </section>
  );
}
