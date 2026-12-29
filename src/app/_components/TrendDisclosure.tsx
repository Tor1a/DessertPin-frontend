import StatusHistory from "@/app/_components/StatusHistory";
import TrendEvidence from "@/app/_components/TrendEvidence";
import { ChevronDownIcon } from "@/app/explore/_components/icons";
import { evidenceLines } from "@/lib/menuIntro";
import { statusHistoryItems } from "@/lib/statusHistory";
import { trendBars } from "@/lib/trendChart";
import type { MenuEvidence, MenuStatus, PublicStatusChange } from "@/lib/types";

type Props = { evidence: MenuEvidence | null; history: PublicStatusChange[]; current: MenuStatus };

// 유행 근거는 판매처 아래에 접어 둔다. 기본 <details>라 서버 HTML 그대로 키보드·화면 읽기 프로그램에서 동작한다.
export default function TrendDisclosure({ evidence, history, current }: Props) {
  // 펼쳐도 아무것도 없는 접힘은 만들지 않는다.
  const empty =
    evidenceLines(evidence).length === 0 &&
    trendBars(evidence?.search ?? null) === null &&
    statusHistoryItems(history, current).length === 0;
  if (empty) {
    return null;
  }
  return (
    <details className="group mt-6">
      {/* summary의 display를 바꾸면 일부 Safari가 펼침 버튼으로 읽지 않아, 배치는 안쪽 span이 맡는다 */}
      <summary className="cursor-pointer list-none rounded-card border border-line bg-surface text-label font-bold text-ink shadow-card hover:bg-sunken [&::-webkit-details-marker]:hidden">
        <span className="flex min-h-11 items-center justify-between gap-3 px-4 lg:px-5">
          유행 근거 보기
          <ChevronDownIcon size={18} className="shrink-0 transition-transform duration-200 group-open:rotate-180" />
        </span>
      </summary>
      <div className="[&>section:first-child]:mt-3">
        <TrendEvidence evidence={evidence} />
        <StatusHistory history={history} current={current} />
      </div>
    </details>
  );
}
