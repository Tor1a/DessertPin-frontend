'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { trendingLimitWarning } from '@/lib/menuDetail';
import { NEXT_STATUSES } from '@/lib/menuTransitions';
import type { AdminMenu, MenuStatus } from '@/lib/types';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

export default function AdminMenusPage() {
  const router = useRouter();
  const [menus, setMenus] = useState<AdminMenu[]>([]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
    try {
      setMenus(await adminFetch<AdminMenu[]>('/api/admin/menus'));
    } catch (err) {
      setError(message(err));
    }
  }, []);

  useEffect(() => {
    adminFetch<AdminMenu[]>('/api/admin/menus').then(setMenus, (err) => setError(message(err)));
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await adminFetch<AdminMenu>('/api/admin/menus', { method: 'POST', body: { name, slug } });
      setName('');
      setSlug('');
      await load();
    } catch (err) {
      setError(message(err));
    }
  }

  async function onChangeStatus(id: number, status: MenuStatus) {
    setError(null);
    try {
      await adminFetch<AdminMenu>(`/api/admin/menus/${id}/status`, { method: 'PATCH', body: { status } });
      await load();
    } catch (err) {
      setError(message(err));
    }
  }

  async function onLogout() {
    try {
      await adminFetch<void>('/api/admin/logout', { method: 'POST' });
      router.push('/admin/login');
    } catch (err) {
      setError(message(err));
    }
  }

  const trendingWarning = trendingLimitWarning(menus.filter((m) => m.status === 'TRENDING').length);
  const visible = showArchived ? menus : menus.filter((m) => m.status !== 'ARCHIVED');

  return (
    <main>
      <h1>메뉴 관리</h1>
      <button type="button" onClick={onLogout}>
        로그아웃
      </button>
      {error && <p role="alert">{error}</p>}

      <form onSubmit={onCreate}>
        <h2>메뉴 등록</h2>
        <label>
          이름 <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>{' '}
        <label>
          slug <input value={slug} onChange={(e) => setSlug(e.target.value)} required />
        </label>{' '}
        <button type="submit">등록</button>
      </form>

      {trendingWarning && <p>{trendingWarning}</p>}
      <label>
        <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> 보관된 메뉴
        보기
      </label>

      <table>
        <thead>
          <tr>
            <th>이름</th>
            <th>slug</th>
            <th>상태</th>
            <th>상태 변경</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((m) => (
            <tr key={m.id}>
              <td>
                <Link href={`/admin/menus/${m.id}`}>{m.name}</Link>
              </td>
              <td>{m.slug}</td>
              <td>{m.status}</td>
              <td>
                {NEXT_STATUSES[m.status].map((next) => (
                  <button key={next} type="button" onClick={() => onChangeStatus(m.id, next)}>
                    {next}
                  </button>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
