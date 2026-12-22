'use client';

import { useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { refreshNotice, riseLabel, weekRows } from '@/lib/trend';
import type { MenuTrend } from '@/lib/types';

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
    <section>
      <h2>검색 추이 (네이버)</h2>
      {!trend ? (
        <p>아직 조회한 적이 없습니다.</p>
      ) : (
        <>
          <p>
            조회 시각:{' '}
            {new Date(trend.fetchedAt).toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' })}
          </p>
          <p>검색어: {trend.keywords.join(', ')}</p>
          <p>{riseLabel(trend)}</p>
          <table>
            <thead>
              <tr>
                <th>주 시작일</th>
                <th>평균 지수</th>
              </tr>
            </thead>
            <tbody>
              {weekRows(trend).map((r) => (
                <tr key={r.weekStart}>
                  <td>{r.weekStart}</td>
                  <td>{r.average}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <small>지수는 조회 기간 안의 상대값이며 실제 검색 횟수가 아닙니다.</small>
          </p>
        </>
      )}
      <button type="button" disabled={refreshing} onClick={onRefresh}>
        지금 조회
      </button>
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
