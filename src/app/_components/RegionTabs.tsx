type Props = {
  regions: { region: string; count: number }[];
  current: string | null;
  onSelect: (region: string) => void;
  className?: string;
};

// 상권을 지역(서울, 경기 등)별로 나눠 볼 때 쓰는 탭. 지역이 하나뿐이면 그리지 않는다.
export default function RegionTabs({
  regions,
  current,
  onSelect,
  className = "",
}: Props) {
  if (regions.length < 2) return null;
  return (
    <div
      role="group"
      aria-label="지역"
      className={`no-scrollbar flex gap-1.5 overflow-x-auto ${className}`}
    >
      {regions.map(({ region, count }) => {
        const on = region === current;
        return (
          <button
            key={region}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(region)}
            className={`inline-flex h-11 shrink-0 items-center gap-1 rounded-chip px-4 text-label font-bold whitespace-nowrap transition-colors ${on ? "bg-coral-soft text-coral-ink" : "text-ink-2 hover:bg-sunken"}`}
          >
            {region}
            <span className="font-medium tabular-nums opacity-70">{count}</span>
          </button>
        );
      })}
    </div>
  );
}
