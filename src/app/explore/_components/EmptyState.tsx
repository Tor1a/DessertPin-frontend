export function EmptyState({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions: { label: string; onClick: () => void; primary?: boolean }[];
}) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      {/* 빈 접시 일러스트 */}
      <svg width="120" height="96" viewBox="0 0 120 96" fill="none" aria-hidden="true">
        <ellipse cx="60" cy="70" rx="50" ry="14" fill="#f2ede6" />
        <ellipse cx="60" cy="66" rx="40" ry="10" fill="#ffffff" stroke="#d8cdc0" strokeWidth="2" />
        <ellipse cx="60" cy="65" rx="26" ry="5.5" fill="none" stroke="#ebe4da" strokeWidth="2" />
        <circle cx="86" cy="30" r="13" fill="#ffeceb" stroke="#ff5a5f" strokeWidth="3" />
        <path d="m95.5 39.5 9 9" stroke="#ff5a5f" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M30 30c2-6 6-6 8 0M42 22c2-6 6-6 8 0" stroke="#d8cdc0" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <h3 className="mt-5 text-title font-bold text-ink">{title}</h3>
      <p className="mt-2 max-w-[22rem] text-body text-ink-2">{description}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={a.onClick}
            className={`h-11 rounded-chip px-5 text-label font-bold transition-colors ${
              a.primary ? 'bg-ink text-white hover:bg-ink-2' : 'border border-line-strong bg-surface text-ink hover:bg-sunken'
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
