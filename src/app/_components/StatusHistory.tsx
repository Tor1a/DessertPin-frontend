import { statusHistoryItems } from "@/lib/statusHistory";
import type { MenuStatus, PublicStatusChange } from "@/lib/types";

export default function StatusHistory({ history, current }: { history: PublicStatusChange[]; current: MenuStatus }) {
  const items = statusHistoryItems(history, current);
  if (items.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="status-history" className="mt-6">
      <h2 id="status-history" className="text-heading font-bold text-ink">
        단계 변경 이력
      </h2>
      <ul className="mt-2 space-y-1.5 text-body text-ink-2 tabular-nums [overflow-wrap:anywhere]">
        {items.map((item) => (
          <li key={item.key}>
            {item.date} · {item.label}
            {item.reason && ` · ${item.reason}`}
          </li>
        ))}
      </ul>
    </section>
  );
}
