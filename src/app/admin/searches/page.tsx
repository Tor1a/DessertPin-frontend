'use client';

import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import type { UnmatchedSearch } from '@/lib/types';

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
    <main>
      <h1>결과가 없었던 검색어(최근 30일)</h1>
      {error && <p role="alert">{error}</p>}
      {searches &&
        (searches.length === 0 ? (
          <p>최근 30일 동안 결과가 없었던 검색어가 없습니다.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>검색어</th>
                <th>건수</th>
                <th>마지막 검색</th>
              </tr>
            </thead>
            <tbody>
              {searches.map((search) => (
                <tr key={search.query}>
                  <td>{search.query}</td>
                  <td>{search.count}</td>
                  <td>{new Date(search.lastSearchedAt).toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
    </main>
  );
}
