'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { trendingLimitWarning } from '@/lib/menuDetail';
import { NEXT_STATUSES } from '@/lib/menuTransitions';
import { progressLine, progressStatus } from '@/lib/signalProgress';
import type { AdminMenu, MenuStatus } from '@/lib/types';
import { MenuStatusBadge } from '../_ui/Badges';
import {
  ALERT,
  BTN_PRIMARY,
  BTN_SECONDARY_SM,
  CARD,
  CHECK_LABEL,
  CHECKBOX,
  FIELD,
  INFO,
  INPUT,
  LINK,
  PAGE,
  PAGE_TITLE,
  SECTION_TITLE,
  TABLE,
  TABLE_WRAP_TALL,
} from '../_ui/styles';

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
    <main className={PAGE}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={PAGE_TITLE}>메뉴 관리</h1>
        <button type="button" onClick={onLogout} className={BTN_SECONDARY_SM}>
          로그아웃
        </button>
      </div>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}

      <form onSubmit={onCreate} className={CARD}>
        <h2 className={SECTION_TITLE}>메뉴 등록</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className={`${FIELD} sm:flex-1`}>
            이름 <input value={name} onChange={(e) => setName(e.target.value)} required className={INPUT} />
          </label>
          <label className={`${FIELD} sm:flex-1`}>
            slug <input value={slug} onChange={(e) => setSlug(e.target.value)} required className={INPUT} />
          </label>
          <button type="submit" className={`${BTN_PRIMARY} self-start sm:self-auto`}>
            등록
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        {trendingWarning && <p className={INFO}>{trendingWarning}</p>}
        <label className={`${CHECK_LABEL} self-start`}>
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className={CHECKBOX}
          />{' '}
          보관된 메뉴 보기
        </label>
      </div>

      <div className={TABLE_WRAP_TALL}>
        <table className={TABLE}>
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
                <td className="min-w-32">
                  <Link href={`/admin/menus/${m.id}`} className={LINK}>
                    {m.name}
                  </Link>
                  {m.progress && (
                    <p className="mt-1 text-caption text-ink-3">
                      {progressLine(m.progress)}
                      <span className="block font-semibold text-ink-2">{progressStatus(m.progress)}</span>
                    </p>
                  )}
                </td>
                <td className="font-mono text-label text-ink-2">{m.slug}</td>
                <td>
                  <MenuStatusBadge status={m.status} />
                </td>
                <td>
                  <div className="flex gap-1.5">
                    {NEXT_STATUSES[m.status].map((next) => (
                      <button
                        key={next}
                        type="button"
                        onClick={() => onChangeStatus(m.id, next)}
                        className={BTN_SECONDARY_SM}
                      >
                        {next}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
