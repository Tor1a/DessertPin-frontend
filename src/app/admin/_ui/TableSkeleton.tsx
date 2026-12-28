import { CARD_BASE, SKELETON } from './styles';

// 목록을 불러오는 동안 표 자리를 잡아 둔다. 화면 낭독기에는 '불러오는 중'만 알린다.
export default function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" className={`${CARD_BASE} p-4`}>
      <span className="sr-only">불러오는 중…</span>
      <div aria-hidden="true" className="flex flex-col gap-3">
        <div className={`${SKELETON} h-5 w-1/3`} />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className={`${SKELETON} h-9`} />
        ))}
      </div>
    </div>
  );
}
