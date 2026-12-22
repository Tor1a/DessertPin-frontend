'use client';

import { Fragment, useRef, useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { changeLabel, slugHint } from '@/lib/discovery';
import type { AdminMenu, Discovery } from '@/lib/types';
import { errorText } from './errors';

type Props = {
  items: Discovery[];
  menus: AdminMenu[];
  onChanged: () => Promise<void>;
  onError: (message: string | null) => void;
  onRegistered: (menuId: number | null) => void;
};

type Open = { id: number; mode: 'register' | 'merge' } | null;

export default function DiscoveryTable({ items, menus, onChanged, onError, onRegistered }: Props) {
  const [open, setOpen] = useState<Open>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [menuId, setMenuId] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false); // busy 상태는 다음 렌더 뒤에야 바뀌므로, 같은 틱의 두 번째 클릭은 ref로 막는다.

  function openRegister(d: Discovery) {
    setOpen({ id: d.id, mode: 'register' });
    setName(d.term);
    setSlug(slugHint(d.term));
  }

  function openMerge(d: Discovery) {
    setOpen({ id: d.id, mode: 'merge' });
    setMenuId('');
  }

  async function act(id: number, action: string, body?: unknown): Promise<unknown> {
    if (inFlight.current) return undefined;
    inFlight.current = true;
    onError(null);
    setBusy(true);
    try {
      const result = await adminFetch<unknown>(`/api/admin/discoveries/${id}/${action}`, { method: 'POST', body });
      onRegistered(null);
      setOpen(null);
      await onChanged();
      return result;
    } catch (err) {
      onError(errorText(err));
      return undefined;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function onRegister(e: FormEvent, id: number) {
    e.preventDefault();
    const result = (await act(id, 'register', { name, slug })) as { menuId: number } | undefined;
    if (result) onRegistered(result.menuId);
  }

  async function onMerge(e: FormEvent, id: number) {
    e.preventDefault();
    await act(id, 'merge', { menuId: Number(menuId) });
  }

  return (
    <table>
      <thead>
        <tr>
          <th>이름</th>
          <th>최근 7일 글</th>
          <th>그 전 7일</th>
          <th>처음 발견</th>
          <th>제목 예시</th>
          <th>동작</th>
        </tr>
      </thead>
      <tbody>
        {items.map((d) => (
          renderRows(d)
        ))}
      </tbody>
    </table>
  );

  function renderRows(d: Discovery) {
    const isOpen = open?.id === d.id;
    return (
      <Fragment key={d.id}>
        <tr>
          <td>{d.term}</td>
          <td>
            {d.recentPosts} ({changeLabel(d.recentPosts, d.previousPosts)})
          </td>
          <td>{d.previousPosts}</td>
          <td>{d.firstSeenDate}</td>
          <td>
            {d.exampleTitles.map((t, i) => (
              <div key={i}>{t}</div>
            ))}
          </td>
          <td>
            <button type="button" disabled={busy} onClick={() => openRegister(d)}>
              등록
            </button>{' '}
            <button type="button" disabled={busy} onClick={() => openMerge(d)}>
              별칭으로
            </button>{' '}
            <button type="button" disabled={busy} onClick={() => act(d.id, 'dismiss')}>
              무시
            </button>
          </td>
        </tr>
        {isOpen && open.mode === 'register' && (
          <tr>
            <td colSpan={6}>
              <form onSubmit={(e) => onRegister(e, d.id)}>
                <label>
                  이름 <input value={name} onChange={(e) => setName(e.target.value)} required />
                </label>{' '}
                <label>
                  slug <input value={slug} onChange={(e) => setSlug(e.target.value)} required />
                </label>{' '}
                <button type="submit" disabled={busy}>
                  확인
                </button>{' '}
                <button type="button" disabled={busy} onClick={() => setOpen(null)}>
                  취소
                </button>
              </form>
            </td>
          </tr>
        )}
        {isOpen && open.mode === 'merge' && (
          <tr>
            <td colSpan={6}>
              <form onSubmit={(e) => onMerge(e, d.id)}>
                <label>
                  메뉴{' '}
                  <select value={menuId} onChange={(e) => setMenuId(e.target.value)} required>
                    <option value="">선택</option>
                    {menus.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>{' '}
                <button type="submit" disabled={busy || menuId === ''}>
                  확인
                </button>{' '}
                <button type="button" disabled={busy} onClick={() => setOpen(null)}>
                  취소
                </button>
              </form>
            </td>
          </tr>
        )}
      </Fragment>
    );
  }
}
