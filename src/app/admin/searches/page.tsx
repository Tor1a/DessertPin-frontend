'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import type { UnmatchedSearch } from '@/lib/types';
import EmptyNote from '@/app/_components/EmptyNote';
import TableSkeleton from '../_ui/TableSkeleton';
import { ALERT, CARD, HINT, LINK, NUM, PAGE, PAGE_TITLE, TABLE, TABLE_WRAP_TALL } from '../_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

export default function AdminSearchesPage() {
  const [searches, setSearches] = useState<UnmatchedSearch[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<UnmatchedSearch[]>('/api/admin/searches/unmatched').then(setSearches, (err) =>
      setError(message(err)),
    );
  }, []);

  return (
    <main className={PAGE}>
      <h1 className={PAGE_TITLE}>결과가 없었던 검색어(최근 30일)</h1>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}
      {!searches && !error && <TableSkeleton />}
      {searches &&
        (searches.length === 0 ? (
          <div className={CARD}>
            <EmptyNote title="최근 30일 동안 결과가 없었던 검색어가 없습니다." compact />
          </div>
        ) : (
          <div className={TABLE_WRAP_TALL}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th>검색어</th>
                  <th className="text-right">건수</th>
                  <th className="text-right">마지막 검색</th>
                  <th>겹치는 후보</th>
                </tr>
              </thead>
              <tbody>
                {searches.map((search) => (
                  <tr key={search.query}>
                    <td className="font-semibold text-ink [overflow-wrap:anywhere]">{search.query}</td>
                    <td className={NUM}>{search.count}</td>
                    <td className={`${NUM} text-ink-2`}>
                      {new Date(search.lastSearchedAt).toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' })}
                    </td>
                    <td>
                      <ul className="flex flex-col gap-1">
                        {search.candidates.map((c) => (
                          <li key={`${c.kind}-${c.id}`} className="[overflow-wrap:anywhere]">
                            <Link href={c.kind === 'MENU' ? `/admin/menus/${c.id}` : '/admin/discoveries'} className={LINK}>
                              {c.name}
                            </Link>
                            {c.kind === 'DISCOVERY' && <span className={HINT}> 발견 단어</span>}
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
    </main>
  );
}
