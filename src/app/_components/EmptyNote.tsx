import type { ReactNode } from "react";

type Props = {
  title: string;
  children?: ReactNode;
  // compact: 홈의 각 영역처럼 좁은 자리에 넣는 작은 빈 상태
  compact?: boolean;
};

// /explore의 EmptyState와 같은 모양의 빈 상태. 버튼 없이 안내만 한다.
export default function EmptyNote({ title, children, compact = false }: Props) {
  return (
    <div
      className={`flex flex-col items-center text-center [overflow-wrap:anywhere] ${
        compact ? "rounded-card border border-dashed border-line-strong px-5 py-8" : "px-6 py-12"
      }`}
    >
      <svg
        width={compact ? 80 : 120}
        height={compact ? 64 : 96}
        viewBox="0 0 120 96"
        fill="none"
        aria-hidden="true"
      >
        <ellipse cx="60" cy="70" rx="50" ry="14" fill="#f2ede6" />
        <ellipse cx="60" cy="66" rx="40" ry="10" fill="#ffffff" stroke="#d8cdc0" strokeWidth="2" />
        <ellipse cx="60" cy="65" rx="26" ry="5.5" fill="none" stroke="#ebe4da" strokeWidth="2" />
        <circle cx="86" cy="30" r="13" fill="#ffeceb" stroke="#ff5a5f" strokeWidth="3" />
        <path d="m95.5 39.5 9 9" stroke="#ff5a5f" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M30 30c2-6 6-6 8 0M42 22c2-6 6-6 8 0" stroke="#d8cdc0" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <p className={`font-bold text-ink ${compact ? "mt-3 text-body" : "mt-5 text-heading lg:text-title"}`}>{title}</p>
      {children && <div className="mt-2 max-w-[26rem] text-body text-ink-2">{children}</div>}
    </div>
  );
}
