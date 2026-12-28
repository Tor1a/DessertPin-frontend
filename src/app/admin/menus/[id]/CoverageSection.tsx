'use client';

import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { coverageLine } from '@/lib/coverage';
import type { AreaCoverage } from '@/lib/types';
import { ALERT, CARD, MUTED, SECTION_TITLE } from '../../_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

export default function CoverageSection({ menuId }: { menuId: number }) {
  const [areas, setAreas] = useState<AreaCoverage[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<{ areas: AreaCoverage[] }>(`/api/admin/menus/${menuId}/coverage`).then(
      (data) => setAreas(data.areas),
      (err) => setError(message(err)),
    );
  }, [menuId]);

  return (
    <section className={`${CARD} lg:col-span-2`}>
      <h2 className={SECTION_TITLE}>조사 범위</h2>
      {error ? (
        <p role="alert" className={`${ALERT} mt-3`}>
          {error}
        </p>
      ) : areas === null ? (
        <p role="status" className={`${MUTED} mt-3`}>
          불러오는 중
        </p>
      ) : areas.length === 0 ? (
        <p className={`${MUTED} mt-3`}>조사 대상 매장이 없어요</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-1.5">
          {areas.map((area) => (
            <li key={area.areaId ?? 'none'} className="text-body text-ink tabular-nums [overflow-wrap:anywhere]">
              {coverageLine(area)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
