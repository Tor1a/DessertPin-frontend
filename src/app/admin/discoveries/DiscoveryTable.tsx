'use client';

import { Fragment, useRef, useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { changeLabel, slugHint } from '@/lib/discovery';
import type { AdminMenu, Discovery } from '@/lib/types';
import {
  BTN_PRIMARY,
  BTN_PRIMARY_SM,
  BTN_SECONDARY,
  BTN_SECONDARY_SM,
  DETAIL_BOX,
  DETAIL_CELL,
  FIELD,
  FORM_ACTIONS,
  INPUT,
  NUM,
  SELECT,
  TABLE,
  TABLE_WRAP_TALL,
} from '../_ui/styles';
import { errorText } from './errors';

// 늘어난 후보는 피스타치오, 줄어든 후보는 흐리게 보여 준다(글자로도 +/− 표시가 있다).
const CHANGE_TONE = (recent: number, previous: number) =>
  previous === 0 || recent > previous ? 'text-pistachio-ink' : recent < previous ? 'text-ink-3' : 'text-ink-2';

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
    <div className={TABLE_WRAP_TALL}>
      <table className={TABLE}>
        <thead>
          <tr>
            <th>이름</th>
            <th className="text-right">최근 7일 글</th>
            <th className="text-right">그 전 7일</th>
            <th className="text-right">처음 발견</th>
            <th>제목 예시</th>
            <th>동작</th>
          </tr>
        </thead>
        <tbody>{items.map((d) => renderRows(d))}</tbody>
      </table>
    </div>
  );

  function renderRows(d: Discovery) {
    const isOpen = open?.id === d.id;
    return (
      <Fragment key={d.id}>
        <tr className={isOpen ? 'bg-cream/70' : undefined}>
          <td className="min-w-28 font-semibold text-ink [overflow-wrap:anywhere]">{d.term}</td>
          <td className={NUM}>
            {d.recentPosts}{' '}
            <span className={`text-caption font-semibold ${CHANGE_TONE(d.recentPosts, d.previousPosts)}`}>
              ({changeLabel(d.recentPosts, d.previousPosts)})
            </span>
          </td>
          <td className={`${NUM} text-ink-2`}>{d.previousPosts}</td>
          <td className={`${NUM} text-ink-2`}>{d.firstSeenDate}</td>
          <td className="min-w-72 text-label text-ink-2">
            {d.exampleTitles.map((t, i) => (
              <div key={i} className="line-clamp-1 [overflow-wrap:anywhere] not-first:mt-1 lg:line-clamp-2">
                {t}
              </div>
            ))}
          </td>
          <td>
            <div className="flex gap-1.5">
              <button type="button" disabled={busy} onClick={() => openRegister(d)} className={BTN_PRIMARY_SM}>
                등록
              </button>{' '}
              <button type="button" disabled={busy} onClick={() => openMerge(d)} className={BTN_SECONDARY_SM}>
                별칭으로
              </button>{' '}
              <button type="button" disabled={busy} onClick={() => act(d.id, 'dismiss')} className={BTN_SECONDARY_SM}>
                무시
              </button>
            </div>
          </td>
        </tr>
        {isOpen && open.mode === 'register' && (
          <tr data-detail="">
            <td colSpan={6} className={DETAIL_CELL}>
              <form onSubmit={(e) => onRegister(e, d.id)} className={`${DETAIL_BOX} flex flex-col gap-3 py-1 sm:flex-row sm:items-end`}>
                <label className={`${FIELD} sm:flex-1`}>
                  이름 <input value={name} onChange={(e) => setName(e.target.value)} required className={INPUT} />
                </label>{' '}
                <label className={`${FIELD} sm:flex-1`}>
                  slug <input value={slug} onChange={(e) => setSlug(e.target.value)} required className={INPUT} />
                </label>{' '}
                <div className={FORM_ACTIONS}>
                  <button type="submit" disabled={busy} className={BTN_PRIMARY}>
                    확인
                  </button>{' '}
                  <button type="button" disabled={busy} onClick={() => setOpen(null)} className={BTN_SECONDARY}>
                    취소
                  </button>
                </div>
              </form>
            </td>
          </tr>
        )}
        {isOpen && open.mode === 'merge' && (
          <tr data-detail="">
            <td colSpan={6} className={DETAIL_CELL}>
              <form onSubmit={(e) => onMerge(e, d.id)} className={`${DETAIL_BOX} flex flex-col gap-3 py-1 sm:flex-row sm:items-end`}>
                <label className={`${FIELD} sm:flex-1`}>
                  메뉴{' '}
                  <select value={menuId} onChange={(e) => setMenuId(e.target.value)} required className={SELECT}>
                    <option value="">선택</option>
                    {menus.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>{' '}
                <div className={FORM_ACTIONS}>
                  <button type="submit" disabled={busy || menuId === ''} className={BTN_PRIMARY}>
                    확인
                  </button>{' '}
                  <button type="button" disabled={busy} onClick={() => setOpen(null)} className={BTN_SECONDARY}>
                    취소
                  </button>
                </div>
              </form>
            </td>
          </tr>
        )}
      </Fragment>
    );
  }
}
