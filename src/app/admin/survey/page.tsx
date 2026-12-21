'use client';

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { buildSubmission, checkedLabel, RESULT_LABELS, type Draft, type DraftEntry } from '@/lib/surveyDraft';
import type { Area, SurveyData, SurveyListing } from '@/lib/types';
import SurveyEditor from './SurveyEditor';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

function cellStatus(listing: SurveyListing | undefined): string | null {
  if (!listing) return null;
  if (listing.hiddenReason === 'STALE') return '숨김(근거 미발견)';
  if (listing.hiddenReason === 'ADMIN') return '숨김(운영자)';
  return listing.active ? null : '종료';
}

export default function AdminSurveyPage() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [areaId, setAreaId] = useState('');
  const [data, setData] = useState<SurveyData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [sessionId, setSessionId] = useState('');
  const [saving, setSaving] = useState(false);
  const [hidingIds, setHidingIds] = useState<ReadonlySet<number>>(new Set());
  const loadSeq = useRef(0);

  const load = useCallback(async (area: string) => {
    const seq = ++loadSeq.current;
    try {
      const next = await adminFetch<SurveyData>(`/api/admin/survey${area ? `?areaId=${encodeURIComponent(area)}` : ''}`);
      if (seq === loadSeq.current) setData(next);
      return true;
    } catch (err) {
      if (seq === loadSeq.current) setError(message(err));
      return false;
    }
  }, []);

  useEffect(() => {
    adminFetch<Area[]>('/api/admin/areas').then(setAreas, (err) => setError(message(err)));
  }, []);

  useEffect(() => {
    const seq = ++loadSeq.current;
    adminFetch<SurveyData>(`/api/admin/survey${areaId ? `?areaId=${encodeURIComponent(areaId)}` : ''}`).then(
      (next) => {
        if (seq === loadSeq.current) setData(next);
      },
      (err) => {
        if (seq === loadSeq.current) setError(message(err));
      },
    );
  }, [areaId]);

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
    const store = data.stores.find((s) => s.id === storeId);
    const built = buildSubmission(sessionId, draft, store?.listings ?? []);
    if (!built.ok) {
      setError(built.message);
      return;
    }
    setSaving(true);
    try {
      await adminFetch(`/api/admin/stores/${storeId}/checks`, { method: 'POST', body: built.body });
    } catch (err) {
      // 실패해도 펼친 행, 초안, sessionId를 그대로 둔다(재시도는 같은 sessionId).
      setError(message(err));
      setSaving(false);
      return;
    }
    closeRow();
    setSaving(false);
    await load(areaId);
  }

  async function toggleHidden(listing: SurveyListing) {
    if (hidingIds.has(listing.storeMenuId)) return;
    setError(null);
    setHidingIds((prev) => new Set(prev).add(listing.storeMenuId));
    try {
      await adminFetch(`/api/admin/store-menus/${listing.storeMenuId}/hidden`, {
        method: 'PATCH',
        body: { hidden: listing.hiddenReason !== 'ADMIN' },
      });
      await load(areaId);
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
    <main>
      <h1>통합 조사</h1>
      {error && <p role="alert">{error}</p>}
      <label>
        상권{' '}
        <select value={areaId} onChange={(e) => {
            closeRow();
            setAreaId(e.target.value);
          }} disabled={saving}>
          <option value="">전체</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>

      {data && (
        <table>
          <thead>
            <tr>
              <th>매장</th>
              {menus.map((m) => (
                <th key={m.id}>{m.name}</th>
              ))}
              <th>최근 조사</th>
              <th>조사</th>
            </tr>
          </thead>
          <tbody>
            {data.stores.map((s) => (
              <Fragment key={s.id}>
                <tr>
                  <td>
                    {s.name}
                    {s.instagramHandle && (
                      <>
                        {' '}
                        <a
                          href={`https://www.instagram.com/${s.instagramHandle}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          @{s.instagramHandle}
                        </a>
                      </>
                    )}
                  </td>
                  {menus.map((m) => {
                    const res = s.results[String(m.id)];
                    const listing = s.listings.find((l) => l.menuId === m.id);
                    const status = cellStatus(listing);
                    return (
                      <td key={m.id}>
                        {res ? RESULT_LABELS[res.result] : '미조사'}
                        {status && <> ({status})</>}
                        {listing && (listing.hiddenReason === 'ADMIN' || (listing.active && !listing.hiddenReason)) && (
                          <>
                            {' '}
                            <button
                              type="button"
                              disabled={hidingIds.has(listing.storeMenuId)}
                              onClick={() => toggleHidden(listing)}
                              aria-label={`${s.name} ${m.name} ${listing.hiddenReason === 'ADMIN' ? '다시 올리기' : '내리기'}`}
                            >
                              {listing.hiddenReason === 'ADMIN' ? '다시 올리기' : '내리기'}
                            </button>
                          </>
                        )}
                      </td>
                    );
                  })}
                  <td>{checkedLabel(s.lastCheckedAt, now)}</td>
                  <td>
                    <button
                      type="button"
                      disabled={saving || openId === s.id}
                      aria-label={`${s.name} 조사`}
                      onClick={() => openRow(s.id)}
                    >
                      조사
                    </button>
                  </td>
                </tr>
                {openId === s.id && (
                  <tr>
                    <td colSpan={menus.length + 3}>
                      <SurveyEditor
                        store={s}
                        menus={menus}
                        draft={draft}
                        saving={saving}
                        onChange={changeDraft}
                        onSave={() => save(s.id)}
                        onCancel={closeRow}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
