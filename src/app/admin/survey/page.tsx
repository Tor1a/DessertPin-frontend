'use client';

import { useSearchParams } from 'next/navigation';
import { Fragment, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import EmptyNote from '@/app/_components/EmptyNote';
import { adminFetch } from '@/lib/adminFetch';
import { dueLabel, emptySurveyTitle, parseDueParam, recheckBadge, surveyCountsLabel, todoBadges, verifiedSourceLabel } from '@/lib/opsFormat';
import {
  buildSubmission,
  checkedLabel,
  conditionLabel,
  hideAction,
  listingLabel,
  partialCheckLabel,
  RESULT_LABELS,
  saveNotice,
  toggleResult,
  type Draft,
  type DraftEntry,
  type SaveResponse,
} from '@/lib/surveyDraft';
import type { Area, CheckResult, SurveyData, SurveyListing } from '@/lib/types';
import { ResultBadge } from '../_ui/Badges';
import TableSkeleton from '../_ui/TableSkeleton';
import {
  ALERT,
  BTN_PRIMARY_SM,
  BTN_SECONDARY_XS,
  CARD,
  CHECK_LABEL,
  CHECKBOX,
  DETAIL_BOX,
  DETAIL_CELL,
  FIELD,
  INFO,
  LINK_BASE,
  MUTED,
  NUM,
  PAGE,
  PAGE_TITLE,
  SELECT,
  TABLE,
  TABLE_WRAP_TALL,
} from '../_ui/styles';
import SurveyCards from './SurveyCards';
import SurveyEditor from './SurveyEditor';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

// 매장 이름 칸을 왼쪽에 붙여, 메뉴가 많아 옆으로 넘겨도 어느 매장인지 보이게 한다.
const STICKY_FIRST_COL = [
  '[&_thead_th:first-child]:left-0 [&_thead_th:first-child]:z-20',
  '[&_tbody_tr:not([data-detail])>td:first-child]:sticky [&_tbody_tr:not([data-detail])>td:first-child]:left-0',
  '[&_tbody_tr:not([data-detail])>td:first-child]:z-[5] [&_tbody_tr:not([data-detail])>td:first-child]:bg-surface',
  '[&_thead_th:first-child]:shadow-[inset_-1px_0_0_var(--color-line)]',
  '[&_tbody_tr:not([data-detail])>td:first-child]:shadow-[inset_-1px_0_0_var(--color-line)]',
].join(' ');

// todoOnly와 loadedAt은 data를 받아올 때의 값이라, 다시 불러오는 동안에도 표와 어긋나지 않는다.
type Loaded = { data: SurveyData; todoOnly: boolean; loadedAt: string };

export default function AdminSurveyPage() {
  return (
    <Suspense
      fallback={
        <main className={PAGE}>
          <h1 className={PAGE_TITLE}>통합 조사</h1>
          <TableSkeleton rows={6} />
        </main>
      }
    >
      <SurveyScreen />
    </Suspense>
  );
}

function SurveyScreen() {
  const todoOnly = parseDueParam(useSearchParams().get('due'));
  const [areas, setAreas] = useState<Area[]>([]);
  const [areaId, setAreaId] = useState('');
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // 휴대폰에서는 화면 위 안내가 안 보이므로, 저장한 카드 아래에도 같은 문구를 남긴다.
  const [saved, setSaved] = useState<{ storeId: string; text: string; reloaded: boolean } | null>(null);
  const cardNoticeRef = useRef<HTMLParagraphElement>(null);
  const topNoticeRef = useRef<HTMLParagraphElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [sessionId, setSessionId] = useState('');
  const [saving, setSaving] = useState(false);
  const [hidingIds, setHidingIds] = useState<ReadonlySet<string>>(new Set());
  const loadSeq = useRef(0);
  const areaRef = useRef('');

  // 어느 시점의 재조회든 현재 필터를 쓴다(상권은 ref에서, 할 일 필터는 주소에서 읽는다).
  const load = useCallback(() => {
    const seq = ++loadSeq.current;
    const due = parseDueParam(new URLSearchParams(window.location.search).get('due'));
    const params = new URLSearchParams();
    if (areaRef.current) params.set('areaId', areaRef.current);
    params.set('due', String(due));
    return adminFetch<SurveyData>(`/api/admin/survey?${params}`).then(
      (data) => {
        if (seq === loadSeq.current) setLoaded({ data, todoOnly: due, loadedAt: new Date().toISOString() });
      },
      (err) => {
        if (seq === loadSeq.current) setError(message(err));
      },
    );
  }, []);

  useEffect(() => {
    adminFetch<Area[]>('/api/admin/areas').then(setAreas, (err) => setError(message(err)));
  }, []);

  useEffect(() => {
    void load();
  }, [areaId, todoOnly, load]);

  // 다시 불러온 뒤라야 폼이 접히고 카드가 빠진 최종 위치를 알 수 있다. 카드가 빠졌으면 화면 위 안내로 간다.
  useEffect(() => {
    if (!saved?.reloaded || window.matchMedia('(min-width: 40rem)').matches) return;
    (cardNoticeRef.current ?? topNoticeRef.current)?.scrollIntoView({ block: 'nearest' });
  }, [saved]);

  function closeRow() {
    setOpenId(null);
    setDraft({});
    setSessionId('');
  }

  // Next는 history.replaceState를 useSearchParams에 반영하므로, 주소만 바꾸면 다시 불러온다.
  function changeTodoOnly(next: boolean) {
    closeRow();
    const { pathname } = window.location;
    window.history.replaceState(null, '', next ? pathname : `${pathname}?due=0`);
  }

  function openRow(id: string) {
    setError(null);
    setSaved(null);
    setOpenId(id);
    setDraft({});
    setSessionId(crypto.randomUUID());
  }

  function changeDraft(menuId: number, entry: DraftEntry) {
    setDraft((prev) => ({ ...prev, [menuId]: entry }));
  }

  function toggle(menuId: number, result: CheckResult, listing: SurveyListing | undefined) {
    setDraft((prev) => toggleResult(prev, menuId, result, listing));
  }

  async function save(storeId: string) {
    if (saving || !data) return;
    setError(null);
    setNotice(null);
    const store = data.stores.find((s) => s.id === storeId);
    const built = buildSubmission(sessionId, draft, store?.listings ?? []);
    if (!built.ok) {
      setError(built.message);
      return;
    }
    setSaving(true);
    let response: SaveResponse | undefined;
    try {
      response = await adminFetch<SaveResponse>(`/api/admin/stores/${storeId}/checks`, {
        method: 'POST',
        body: built.body,
      });
    } catch (err) {
      // 실패해도 펼친 행, 초안, sessionId를 그대로 둔다(재시도는 같은 sessionId).
      setError(message(err));
      setSaving(false);
      return;
    }
    const text = saveNotice(response);
    setNotice(text);
    const result = text ? { storeId, text, reloaded: false } : null;
    setSaved(result);
    closeRow();
    setSaving(false);
    await load();
    // 그 사이 다른 카드를 열었으면 화면을 옮기지 않는다.
    if (result) setSaved((prev) => (prev === result ? { ...result, reloaded: true } : prev));
  }

  async function toggleHidden(listing: SurveyListing) {
    if (hidingIds.has(listing.storeMenuId)) return;
    setError(null);
    setHidingIds((prev) => new Set(prev).add(listing.storeMenuId));
    try {
      await adminFetch(`/api/admin/store-menus/${listing.storeMenuId}/hidden`, {
        method: 'PATCH',
        body: { hidden: hideAction(listing) === 'HIDE' },
      });
      await load();
    } catch (err) {
      setError(message(err));
    } finally {
      setHidingIds((prev) => {
        const next = new Set(prev);
        next.delete(listing.storeMenuId);
        return next;
      });
    }
  }

  const now = new Date();
  const data = loaded?.data;
  const menus = data?.menus ?? [];
  const emptyTitle = loaded ? emptySurveyTitle(loaded.data.stores.length, loaded.todoOnly) : null;
  // 필터가 바뀌어 펼친 매장이 목록에서 빠지면 다른 매장의 조사 버튼을 막지 않는다.
  const openShown = data?.stores.some((s) => s.id === openId) ?? false;

  return (
    <main className={PAGE}>
      <h1 className={PAGE_TITLE}>통합 조사</h1>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}
      {notice && (
        <p ref={topNoticeRef} role="status" className={`${INFO} scroll-mt-28`}>
          {notice}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className={`${FIELD} w-full sm:w-64`}>
          상권{' '}
          <select
            value={areaId}
            onChange={(e) => {
              closeRow();
              areaRef.current = e.target.value;
              setAreaId(e.target.value);
            }}
            disabled={saving}
            className={SELECT}
          >
            <option value="">전체</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className={CHECK_LABEL}>
          <input
            type="checkbox"
            checked={todoOnly}
            onChange={(e) => changeTodoOnly(e.target.checked)}
            disabled={saving}
            className={CHECKBOX}
          />
          할 일만
        </label>
      </div>

      {!loaded && !error && <TableSkeleton rows={6} />}
      {data && <p className={MUTED}>{surveyCountsLabel(data.counts, loaded.todoOnly)}</p>}
      {emptyTitle && (
        <div className={CARD}>
          <EmptyNote title={emptyTitle} compact />
        </div>
      )}
      {loaded && data && !(loaded.todoOnly && data.stores.length === 0) && (
        <div className={`${TABLE_WRAP_TALL} hidden sm:block`}>
          <table className={`${TABLE} ${STICKY_FIRST_COL}`}>
            <thead>
              <tr>
                <th>매장</th>
                {menus.map((m) => (
                  <th key={m.id}>{m.name}</th>
                ))}
                <th className="text-right">최근 조사</th>
                <th className="text-right">조사 기한</th>
                <th>조사</th>
              </tr>
            </thead>
            <tbody>
              {data.stores.map((s) => (
                <Fragment key={s.id}>
                  <tr className={openId === s.id ? 'bg-cream/70' : undefined}>
                    <td className="min-w-36">
                      <span className="font-semibold text-ink [overflow-wrap:anywhere]">{s.name}</span>
                      <span className="block text-caption font-semibold text-amber-ink empty:hidden [overflow-wrap:anywhere]">
                        {recheckBadge(s.rechecks)}
                      </span>
                      <span className="block text-caption font-semibold text-amber-ink empty:hidden">
                        {todoBadges(s.todoReasons, recheckBadge(s.rechecks)).join(' · ')}
                      </span>
                      {s.instagramHandle && (
                        <>
                          {' '}
                          <a
                            href={`https://www.instagram.com/${s.instagramHandle}/`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${LINK_BASE} block text-caption font-medium text-ink-2`}
                          >
                            @{s.instagramHandle}
                          </a>
                        </>
                      )}
                    </td>
                    {menus.map((m) => {
                      const res = s.results[String(m.id)];
                      const listing = s.listings.find((l) => l.menuId === m.id);
                      const status = listing ? listingLabel(listing) : '';
                      const condition = listing ? conditionLabel(listing) : '';
                      const action = listing ? (hideAction(listing) === 'HIDE' ? '내리기' : '다시 올리기') : '';
                      const source = listing ? verifiedSourceLabel(listing.verifiedBy, listing.lastVerifiedAt, loaded.loadedAt) : null;
                      return (
                        <td key={m.id} className="min-w-36">
                          <div className="flex flex-col items-start gap-1">
                            <ResultBadge result={res ? res.result : null}>
                              {res ? RESULT_LABELS[res.result] : '미조사'}
                            </ResultBadge>
                            {status && <span className="text-caption font-semibold text-amber-ink"> {status}</span>}
                            {condition && (
                              <span className="text-caption text-ink-2 [overflow-wrap:anywhere]"> {condition}</span>
                            )}
                            {source && <span className="text-caption text-ink-2"> {source}</span>}
                            {listing && (
                              <>
                                {' '}
                                <button
                                  type="button"
                                  disabled={hidingIds.has(listing.storeMenuId)}
                                  onClick={() => toggleHidden(listing)}
                                  aria-label={`${s.name} ${m.name} ${action}`}
                                  className={`${BTN_SECONDARY_XS} mt-0.5`}
                                >
                                  {action}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      );
                    })}
                    <td className={`${NUM} text-label text-ink-2`}>
                      {checkedLabel(s.lastCheckedAt, now)}
                      <span className="block text-caption empty:hidden">
                        {partialCheckLabel(s.lastCheckedAt, s.lastPartialCheckedAt)}
                      </span>
                    </td>
                    <td className={`${NUM} text-label text-ink-2`}>
                      {dueLabel(s.lastCheckedAt, s.dueAt, loaded.loadedAt)}
                    </td>
                    <td>
                      <button
                        type="button"
                        disabled={saving || openShown}
                        aria-label={`${s.name} 조사`}
                        onClick={() => openRow(s.id)}
                        className={BTN_PRIMARY_SM}
                      >
                        조사
                      </button>
                    </td>
                  </tr>
                  {openId === s.id && (
                    <tr data-detail="">
                      <td colSpan={menus.length + 4} className={DETAIL_CELL}>
                        <div className={DETAIL_BOX}>
                          <SurveyEditor
                            store={s}
                            menus={menus}
                            draft={draft}
                            saving={saving}
                            onChange={changeDraft}
                            onToggle={toggle}
                            onSave={() => save(s.id)}
                            onCancel={closeRow}
                          />
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {loaded && data && !(loaded.todoOnly && data.stores.length === 0) && (
        <SurveyCards
          stores={data.stores}
          menus={menus}
          loadedAt={loaded.loadedAt}
          openId={openShown ? openId : null}
          draft={draft}
          saving={saving}
          error={error}
          saved={saved}
          savedNoticeRef={cardNoticeRef}
          onOpen={openRow}
          onChange={changeDraft}
          onToggle={toggle}
          onSave={save}
          onCancel={closeRow}
        />
      )}
    </main>
  );
}
