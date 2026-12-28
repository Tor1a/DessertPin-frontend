import type { CheckResult, MenuStatus } from '@/lib/types';

// 색만으로 뜻을 전하지 않도록 글자(값)를 그대로 쓰고, 색은 차분한 면 + 진한 글자로만 구분한다.
const CHIP =
  "inline-flex h-6 items-center gap-1.5 rounded-chip border px-2.5 text-micro font-semibold whitespace-nowrap before:size-1.5 before:shrink-0 before:rounded-full before:bg-current before:content-['']";

const MENU_STATUS: Record<MenuStatus, string> = {
  CANDIDATE: 'border-dashed border-line-strong bg-surface text-ink-2',
  TRENDING: 'border-transparent bg-coral-soft text-coral-deep',
  STEADY: 'border-transparent bg-pistachio-soft text-pistachio-ink',
  FADING: 'border-transparent bg-amber-soft text-amber-ink',
  ARCHIVED: 'border-transparent bg-sunken text-ink-3',
};

export function MenuStatusBadge({ status }: { status: MenuStatus }) {
  return <span className={`${CHIP} ${MENU_STATUS[status]}`}>{status}</span>;
}

// 조사 결과 색. 판정 버튼(눌린 상태)도 같은 색을 쓴다.
export const RESULT_TONE: Record<CheckResult, string> = {
  FOUND: 'border-transparent bg-pistachio-soft text-pistachio-ink',
  NOT_FOUND: 'border-transparent bg-sunken text-ink-2',
  ENDED: 'border-transparent bg-amber-soft text-amber-ink',
  INCONCLUSIVE: 'border-dashed border-line-strong bg-surface text-ink-2',
};

export function ResultBadge({ result, children }: { result: CheckResult | null; children: string }) {
  if (result === null) {
    return <span className="text-caption font-medium whitespace-nowrap text-ink-3">{children}</span>;
  }
  return <span className={`${CHIP} ${RESULT_TONE[result]}`}>{children}</span>;
}

// 신호 판정. 판정에서 빠지는 신호는 흐리게 그린다.
export function StandingBadge({ excluded, children }: { excluded: boolean; children: string }) {
  const tone = excluded ? 'border-transparent bg-sunken text-ink-3' : 'border-line-strong bg-surface text-ink';
  return <span className={`${CHIP} ${tone}`}>{children}</span>;
}

// 매장 상태 등 보조 정보를 담는 중립 칩
export function NeutralChip({ children }: { children: string }) {
  return (
    <span className="inline-flex h-6 items-center rounded-chip border border-line-strong bg-surface px-2.5 text-micro font-semibold whitespace-nowrap text-ink-2">
      {children}
    </span>
  );
}
