'use client';

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import {
  buildSubmission,
  checkedLabel,
  conditionLabel,
  hideAction,
  listingLabel,
  RESULT_LABELS,
  saveNotice,
  type Draft,
  type DraftEntry,
  type SaveResponse,
} from '@/lib/surveyDraft';
import type { Area, SurveyData, SurveyListing } from '@/lib/types';
import { ResultBadge } from '../_ui/Badges';
import TableSkeleton from '../_ui/TableSkeleton';
import {
  ALERT,
  BTN_PRIMARY_SM,
  BTN_SECONDARY_XS,
  DETAIL_BOX,
  DETAIL_CELL,
  FIELD,
  INFO,
  LINK_BASE,
  NUM,
  PAGE,
  PAGE_TITLE,
  SELECT,
  TABLE,
  TABLE_WRAP_TALL,
} from '../_ui/styles';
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

export default function AdminSurveyPage() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [areaId, setAreaId] = useState('');
  const [data, setData] = useState<SurveyData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [sessionId, setSessionId] = useState('');
  const [saving, setSaving] = useState(false);
  const [hidingIds, setHidingIds] = useState<ReadonlySet<string>>(new Set());
  const loadSeq = useRef(0);
  const areaRef = useRef('');

  // 어느 시점의 재조회든 현재 상권 필터를 쓴다(필터는 ref에서 읽는다).
  const load = useCallback(() => {
    const seq = ++loadSeq.current;
    const area = areaRef.current;
    return adminFetch<SurveyData>(`/api/admin/survey${area ? `?areaId=${encodeURIComponent(area)}` : ''}`).then(
      (next) => {
        if (seq === loadSeq.current) setData(next);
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
  }, [areaId, load]);

  function closeRow() {
    setOpenId(null);
    setDraft({});
    setSessionId('');
  }

  function openRow(id: string) {
    setError(null);
    setOpenId(id);
    setDraft({});
    setSessionId(crypto.randomUUID());
  }

  function changeDraft(menuId: number, entry: DraftEntry | null) {
    setDraft((prev) => {
      const next = { ...prev };
      if (entry) next[menuId] = entry;
      else delete next[menuId];
      return next;
    });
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
    setNotice(saveNotice(response));
    closeRow();
    setSaving(false);
    await load();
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
  const menus = data?.menus ?? [];

  return (
    <main className={PAGE}>
      <h1 className={PAGE_TITLE}>통합 조사</h1>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className={INFO}>
          {notice}
        </p>
      )}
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

      {!data && !error && <TableSkeleton rows={6} />}
      {data && (
        <div className={TABLE_WRAP_TALL}>
          <table className={`${TABLE} ${STICKY_FIRST_COL}`}>
            <thead>
              <tr>
                <th>매장</th>
                {menus.map((m) => (
                  <th key={m.id}>{m.name}</th>
                ))}
                <th className="text-right">최근 조사</th>
                <th>조사</th>
              </tr>
            </thead>
            <tbody>
              {data.stores.map((s) => (
                <Fragment key={s.id}>
                  <tr className={openId === s.id ? 'bg-cream/70' : undefined}>
                    <td className="min-w-36">
                      <span className="font-semibold text-ink [overflow-wrap:anywhere]">{s.name}</span>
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
                    <td className={`${NUM} text-label text-ink-2`}>{checkedLabel(s.lastCheckedAt, now)}</td>
                    <td>
                      <button
                        type="button"
                        disabled={saving || openId !== null}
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
                      <td colSpan={menus.length + 3} className={DETAIL_CELL}>
                        <div className={DETAIL_BOX}>
                          <SurveyEditor
                            store={s}
                            menus={menus}
                            draft={draft}
                            saving={saving}
                            onChange={changeDraft}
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
    </main>
  );
}
