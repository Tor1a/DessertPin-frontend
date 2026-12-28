import type { TrendBar } from "@/lib/trendChart";

export default function SearchTrendChart({ bars }: { bars: TrendBar[] }) {
  return (
    <figure className="mt-4">
      <div aria-hidden="true" className="flex gap-1.5">
        {bars.map((bar) => (
          <div key={bar.from} className="min-w-0 flex-1">
            <div className="flex h-20 items-end border-b border-line">
              <div
                className={`w-full rounded-t-sm ${bar.latest ? "bg-coral" : "bg-coral/30"}`}
                style={{ height: `${bar.heightPct}%` }}
              />
            </div>
            <p className="mt-1 text-center text-caption text-ink-3 tabular-nums">{bar.label}</p>
          </div>
        ))}
      </div>
      <ul className="sr-only">
        {bars.map((bar) => (
          <li key={bar.from}>{`${bar.label} 주: ${bar.avg.toFixed(1)}`}</li>
        ))}
      </ul>
      <figcaption className="mt-2 text-caption text-ink-3">최근 8주 · 네이버 검색 상대 지수</figcaption>
    </figure>
  );
}
