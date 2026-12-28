'use client';

import Link from 'next/link';
import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { slugHint } from '@/lib/discovery';
import { kstDateTime } from '@/lib/publicFormat';
import { decisionLabel, evidenceTargets, keepOpen } from '@/lib/searchDecision';
import type { AdminMenu, SearchDecision, SearchDecisionAction, UnmatchedSearch } from '@/lib/types';
import EmptyNote from '@/app/_components/EmptyNote';
import TableSkeleton from '../_ui/TableSkeleton';
import {
  ALERT,
  BTN_PRIMARY,
  BTN_PRIMARY_SM,
  BTN_SECONDARY,
  BTN_SECONDARY_SM,
  CARD,
  DETAIL_BOX,
  DETAIL_CELL,
  FIELD,
  FORM_ACTIONS,
  HINT,
  INPUT,
  LINK,
  NUM,
  PAGE,
  PAGE_TITLE,
  SECTION_TITLE,
  SELECT,
  TABLE,
  TABLE_WRAP,
  TABLE_WRAP_TALL,
} from '../_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

const DECISIONS_PATH = '/api/admin/searches/decisions';

const fetchAll = () =>
  Promise.all([
    adminFetch<UnmatchedSearch[]>('/api/admin/searches/unmatched'),
    adminFetch<SearchDecision[]>(DECISIONS_PATH),
    adminFetch<AdminMenu[]>('/api/admin/menus'),
  ]);

type Open = { query: string; mode: Exclude<SearchDecisionAction, 'DISMISSED'> } | null;

export default function AdminSearchesPage() {
  const [searches, setSearches] = useState<UnmatchedSearch[] | null>(null);
  const [decisions, setDecisions] = useState<SearchDecision[]>([]);
  const [menus, setMenus] = useState<AdminMenu[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [menuId, setMenuId] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false); // busy 상태는 다음 렌더 뒤에야 바뀌므로, 같은 틱의 두 번째 클릭은 ref로 막는다.

  const apply = useCallback(([unmatched, decided, allMenus]: Awaited<ReturnType<typeof fetchAll>>) => {
    setSearches(unmatched);
    setDecisions(decided);
    setMenus(allMenus);
    setOpen((current) => keepOpen(current, unmatched));
  }, []);

  useEffect(() => {
    fetchAll().then(apply, (err) => setError(message(err)));
  }, [apply]);

  async function send(path: string, init: { method: string; body?: unknown }) {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    setBusy(true);
    try {
      await adminFetch<unknown>(path, init);
    } catch (err) {
      setError(message(err));
    }
    // 실패해도(이미 처리됨 등) 다시 읽어 낡은 줄과 버튼을 없앤다. 처리 오류 메시지는 유지한다.
    try {
      apply(await fetchAll());
    } catch (err) {
      setError((current) => current ?? message(err));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function decide(query: string, action: SearchDecisionAction, extra?: { name?: string; slug?: string; menuId?: number }) {
    return send(DECISIONS_PATH, { method: 'POST', body: { query, action, ...extra } });
  }

  function openForm(query: string, mode: NonNullable<Open>['mode']) {
    setOpen({ query, mode });
    setName(query);
    setSlug(slugHint(query));
    setMenuId('');
  }

  function onSubmit(e: FormEvent, { query, mode }: NonNullable<Open>) {
    e.preventDefault();
    void decide(query, mode, mode === 'REGISTERED' ? { name, slug } : { menuId: Number(menuId) });
  }

  function onUndo(query: string) {
    if (!window.confirm(`'${query}' 처리를 되돌릴까요? 만든 메뉴·별칭·근거는 그대로 남습니다.`)) return;
    void send(`${DECISIONS_PATH}?query=${encodeURIComponent(query)}`, { method: 'DELETE' });
  }

  function renderForm(search: UnmatchedSearch, current: NonNullable<Open>) {
    const options =
      current.mode === 'EVIDENCE' ? evidenceTargets(search.candidates) : menus.filter((m) => m.status !== 'ARCHIVED');
    return (
      <tr data-detail="">
        <td colSpan={5} className={DETAIL_CELL}>
          <form
            onSubmit={(e) => onSubmit(e, current)}
            className={`${DETAIL_BOX} flex flex-col gap-3 py-1 sm:flex-row sm:items-end`}
          >
            {current.mode === 'REGISTERED' ? (
              <>
                <label className={`${FIELD} sm:flex-1`}>
                  이름 <input value={name} onChange={(e) => setName(e.target.value)} required className={INPUT} />
                </label>{' '}
                <label className={`${FIELD} sm:flex-1`}>
                  slug <input value={slug} onChange={(e) => setSlug(e.target.value)} required className={INPUT} />
                </label>
              </>
            ) : (
              <label className={`${FIELD} sm:flex-1`}>
                메뉴{' '}
                <select value={menuId} onChange={(e) => setMenuId(e.target.value)} required className={SELECT}>
                  <option value="">선택</option>
                  {options.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            )}{' '}
            <div className={FORM_ACTIONS}>
              <button type="submit" disabled={busy || (current.mode !== 'REGISTERED' && menuId === '')} className={BTN_PRIMARY}>
                확인
              </button>{' '}
              <button type="button" disabled={busy} onClick={() => setOpen(null)} className={BTN_SECONDARY}>
                취소
              </button>
            </div>
          </form>
        </td>
      </tr>
    );
  }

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
                  <th>동작</th>
                </tr>
              </thead>
              <tbody>
                {searches.map((search) => (
                  <Fragment key={search.query}>
                    <tr className={open?.query === search.query ? 'bg-cream/70' : undefined}>
                      <td className="min-w-28 font-semibold text-ink [overflow-wrap:anywhere]">{search.query}</td>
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
                      <td>
                        <div className="flex gap-1.5">
                          <button type="button" disabled={busy} onClick={() => openForm(search.query, 'REGISTERED')} className={BTN_PRIMARY_SM}>
                            후보로 등록
                          </button>{' '}
                          <button type="button" disabled={busy} onClick={() => openForm(search.query, 'ALIASED')} className={BTN_SECONDARY_SM}>
                            별칭 연결
                          </button>{' '}
                          {evidenceTargets(search.candidates).length > 0 && (
                            <button type="button" disabled={busy} onClick={() => openForm(search.query, 'EVIDENCE')} className={BTN_SECONDARY_SM}>
                              근거 추가
                            </button>
                          )}{' '}
                          <button type="button" disabled={busy} onClick={() => decide(search.query, 'DISMISSED')} className={BTN_SECONDARY_SM}>
                            무시
                          </button>
                        </div>
                      </td>
                    </tr>
                    {open?.query === search.query && renderForm(search, open)}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      {searches && (
        <details>
          <summary className={`${SECTION_TITLE} cursor-pointer`}>처리한 검색어</summary>
          <div className="mt-3">
            {decisions.length === 0 ? (
              <div className={CARD}>
                <EmptyNote title="처리한 검색어가 없습니다." compact />
              </div>
            ) : (
              <div className={TABLE_WRAP}>
                <table className={TABLE}>
                  <thead>
                    <tr>
                      <th>검색어</th>
                      <th>처리</th>
                      <th>메뉴</th>
                      <th className="text-right">처리 시각</th>
                      <th>동작</th>
                    </tr>
                  </thead>
                  <tbody>
                    {decisions.map((d) => (
                      <tr key={d.query}>
                        <td className="min-w-28 font-semibold text-ink [overflow-wrap:anywhere]">{d.query}</td>
                        <td className="whitespace-nowrap">{decisionLabel(d.action)}</td>
                        <td className="[overflow-wrap:anywhere]">
                          {d.menuId !== null && (
                            <Link href={`/admin/menus/${d.menuId}`} className={LINK}>
                              {d.menuName}
                            </Link>
                          )}
                        </td>
                        <td className={`${NUM} text-ink-2`}>
                          {kstDateTime(d.decidedAt)}
                        </td>
                        <td>
                          <button type="button" disabled={busy} onClick={() => onUndo(d.query)} className={BTN_SECONDARY_SM}>
                            되돌리기
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </details>
      )}
    </main>
  );
}
