import { STATUS_LABELS } from "@/lib/publicFormat";
import type { MenuStatus } from "@/lib/types";

// 상태는 사실만 알리므로 색으로 강조하지 않는 중립 뱃지로 그린다. 후보 메뉴에는 그리지 않는다.
export default function StatusBadge({ status }: { status: MenuStatus }) {
  if (status === "CANDIDATE") {
    return null;
  }
  return (
    <span className="inline-flex h-6 items-center rounded-chip border border-line-strong bg-surface px-2.5 text-micro font-semibold whitespace-nowrap text-ink-2">
      {STATUS_LABELS[status]}
    </span>
  );
}
