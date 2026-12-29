import { discoveryOriginLine } from '@/lib/discovery';
import { searchOriginLine } from '@/lib/searchDecision';
import type { MenuOrigins } from '@/lib/types';
import { CARD, SECTION_TITLE } from '../../_ui/styles';

export default function OriginsSection({ origins }: { origins: MenuOrigins }) {
  const lines = [...origins.searches.map(searchOriginLine), ...origins.discoveries.map(discoveryOriginLine)];
  if (lines.length === 0) return null;
  return (
    <section className={`${CARD} lg:col-span-2`}>
      <h2 className={SECTION_TITLE}>발견 경로</h2>
      <ul className="mt-3 flex flex-col gap-1.5 text-body text-ink-2 [overflow-wrap:anywhere]">
        {lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </section>
  );
}
