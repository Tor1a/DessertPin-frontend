import type { TrendBar } from "@/lib/trendChart";

// 처음과 마지막을 포함해 서로 두 칸 이상 떨어진 주(8주면 1·3·6·8번째)
function showsOnNarrow(index: number, count: number): boolean {
  return index === 0 || index === 2 || index === count - 3 || index === count - 1;
}

export default function SearchTrendChart({ bars }: { bars: TrendBar[] }) {
  return (
    <figure className="mt-4">
      <div aria-hidden="true" className="flex gap-1.5">
        {bars.map((bar, i) => (
          <div key={bar.from} className="min-w-0 flex-1">
            <div className="flex h-20 items-end border-b border-line">
              <div
                className={`w-full rounded-t-sm ${bar.latest ? "bg-coral-ink" : "bg-coral/60"}`}
                style={{ height: `${bar.heightPct}%` }}
              />
            </div>
            {/* 좁은 화면은 칸보다 날짜가 넓어 몇 개만 보여준다. flex 가운데 정렬이라 넘친 글자는 양옆으로 고르게 나간다. */}
            <p
              className={`mt-1 flex justify-center text-caption whitespace-nowrap text-ink-3 tabular-nums ${
                showsOnNarrow(i, bars.length) ? "" : "invisible sm:visible"
              }`}
            >
              {bar.label}
            </p>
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
