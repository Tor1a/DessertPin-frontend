'use client';

import { useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { refreshNotice, riseLabel, weekRows } from '@/lib/trend';
import type { MenuTrend } from '@/lib/types';
import { BTN_SECONDARY_SM, CARD, HINT, MUTED, NOTICE, NUM, SECTION_TITLE, TABLE } from '../../_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

type Props = {
  menuId: number;
  trend: MenuTrend | null;
  onChanged: () => Promise<void>;
  onError: (message: string | null) => void;
};

export default function TrendSection({ menuId, trend, onChanged, onError }: Props) {
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function onRefresh() {
    onError(null);
    setNotice(null);
    setRefreshing(true);
    try {
      const result = await adminFetch<MenuTrend>(`/api/admin/menus/${menuId}/trend/refresh`, { method: 'POST' });
      setNotice(refreshNotice(result));
      await onChanged();
    } catch (err) {
      onError(message(err));
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={SECTION_TITLE}>검색 추이 (네이버)</h2>
        <button type="button" disabled={refreshing} onClick={onRefresh} className={BTN_SECONDARY_SM}>
          지금 조회
        </button>
      </div>
      {notice && (
        <p role="status" className={`${NOTICE} mt-3`}>
          {notice}
        </p>
      )}
      {!trend ? (
        <p className={`${MUTED} mt-3`}>아직 조회한 적이 없습니다.</p>
      ) : (
        <>
          <div className="mt-3 flex flex-col gap-1 text-label text-ink-2">
            <p>
              조회 시각:{' '}
              <span className="text-ink tabular-nums">
                {new Date(trend.fetchedAt).toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' })}
              </span>
            </p>
            <p className="[overflow-wrap:anywhere]">검색어: {trend.keywords.join(', ')}</p>
          </div>
          <p className="mt-2 text-body font-bold text-ink">{riseLabel(trend)}</p>
          <div className="mt-3 overflow-x-auto rounded-control border border-line">
            <table className={TABLE}>
              <thead>
                <tr>
                  <th>주 시작일</th>
                  <th className="text-right">평균 지수</th>
                </tr>
              </thead>
              <tbody>
                {weekRows(trend).map((r) => (
                  <tr key={r.weekStart}>
                    <td className="tabular-nums whitespace-nowrap">{r.weekStart}</td>
                    <td className={NUM}>{r.average}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2">
            <small className={HINT}>지수는 조회 기간 안의 상대값이며 실제 검색 횟수가 아닙니다.</small>
          </p>
        </>
      )}
    </section>
  );
}
