'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { buildStorePatch, parseAreaForm, parseStoreForm, pruneAreaIds } from '@/lib/storeForm';
import type { AdminStore, Area } from '@/lib/types';
import type { StoreEditValues } from './StoreEditForm';
import StoreTable, { type StorePatch } from './StoreTable';
import {
  ALERT,
  BTN_DANGER_SM,
  BTN_PRIMARY,
  CARD,
  CHECK_LABEL,
  CHECKBOX,
  FIELD,
  FIELDSET,
  FORM_ACTIONS,
  FORM_GRID,
  INPUT,
  LEGEND,
  PAGE,
  PAGE_TITLE,
  SECTION_TITLE,
  SUB_TITLE,
} from '../_ui/styles';
import TableSkeleton from '../_ui/TableSkeleton';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

export default function AdminStoresPage() {
  return (
    <Suspense
      fallback={
        <main className={PAGE}>
          <h1 className={PAGE_TITLE}>상권과 매장</h1>
          <TableSkeleton rows={6} />
        </main>
      }
    >
      <StoresScreen />
    </Suspense>
  );
}

function StoresScreen() {
  // 제보 검수에서 '매장 등록하러 가기'로 오면 이름을 채워 둔다.
  const prefill = useSearchParams().get('name') ?? '';
  const [areas, setAreas] = useState<Area[]>([]);
  const [stores, setStores] = useState<AdminStore[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [areaSaving, setAreaSaving] = useState(false);
  const [storeSaving, setStoreSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [deletingAreaId, setDeletingAreaId] = useState<number | null>(null);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());

  const [areaSlug, setAreaSlug] = useState('');
  const [areaName, setAreaName] = useState('');
  const [areaLat, setAreaLat] = useState('');
  const [areaLng, setAreaLng] = useState('');

  const [name, setName] = useState(prefill);
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [instagram, setInstagram] = useState('');
  const [orderUrl, setOrderUrl] = useState('');
  const [areaIds, setAreaIds] = useState<number[]>([]);

  const loadAreas = useCallback(async () => {
    try {
      const fresh = await adminFetch<Area[]>('/api/admin/areas');
      setAreas(fresh);
      setAreaIds((prev) => pruneAreaIds(prev, fresh));
    } catch (err) {
      setError(message(err));
    }
  }, []);

  const loadStores = useCallback(async () => {
    try {
      setStores(await adminFetch<AdminStore[]>('/api/admin/stores'));
    } catch (err) {
      setError(message(err));
    }
  }, []);

  useEffect(() => {
    adminFetch<Area[]>('/api/admin/areas').then(setAreas, (err) => setError(message(err)));
    adminFetch<AdminStore[]>('/api/admin/stores').then(setStores, (err) => setError(message(err)));
  }, []);

  async function onCreateArea(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = parseAreaForm({ slug: areaSlug, name: areaName, centerLat: areaLat, centerLng: areaLng });
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }
    setAreaSaving(true);
    try {
      await adminFetch<Area>('/api/admin/areas', {
        method: 'POST',
        body: parsed.value,
      });
      setAreaSlug('');
      setAreaName('');
      setAreaLat('');
      setAreaLng('');
      await loadAreas();
    } catch (err) {
      setError(message(err));
    } finally {
      setAreaSaving(false);
    }
  }

  async function onCreateStore(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = parseStoreForm({ name, address, lat, lng, instagram, orderUrl, areaIds });
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }
    setStoreSaving(true);
    try {
      await adminFetch<AdminStore>('/api/admin/stores', { method: 'POST', body: parsed.value });
      setName('');
      setAddress('');
      setLat('');
      setLng('');
      setInstagram('');
      setOrderUrl('');
      setAreaIds([]);
      await loadStores();
    } catch (err) {
      setError(message(err));
    } finally {
      setStoreSaving(false);
    }
  }

  async function onPatchStore(id: string, patch: StorePatch) {
    setError(null);
    setPendingIds((prev) => new Set(prev).add(id));
    try {
      const updated = await adminFetch<AdminStore>(`/api/admin/stores/${id}`, {
        method: 'PATCH',
        body: patch,
      });
      setStores((prev) => prev.map((s) => (s.id === id ? updated : s)));
    } catch (err) {
      setError(message(err));
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  async function onSaveEdit(store: AdminStore, values: StoreEditValues) {
    setError(null);
    const built = buildStorePatch(store, values);
    if (!built.ok) {
      setError(built.message);
      return;
    }
    setEditSaving(true);
    try {
      const updated = await adminFetch<AdminStore>(`/api/admin/stores/${store.id}`, {
        method: 'PATCH',
        body: built.patch,
      });
      setStores((prev) => prev.map((s) => (s.id === store.id ? updated : s)));
      setEditingId(null);
    } catch (err) {
      // 실패하면 폼을 열어 둔다(입력값은 폼이 그대로 가진다).
      setError(message(err));
    } finally {
      setEditSaving(false);
    }
  }

  async function onDeleteStore(store: AdminStore) {
    if (!window.confirm(`'${store.name}' 매장을 삭제할까요? 조사 기록과 판매 관계도 함께 지워지며 되돌릴 수 없습니다.`)) return;
    setError(null);
    setPendingIds((prev) => new Set(prev).add(store.id));
    try {
      await adminFetch<void>(`/api/admin/stores/${store.id}`, { method: 'DELETE' });
      if (editingId === store.id) setEditingId(null);
      await loadStores();
    } catch (err) {
      setError(message(err));
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(store.id);
        return next;
      });
    }
  }

  async function onDeleteArea(area: Area) {
    if (!window.confirm(`'${area.name}' 상권을 삭제할까요? 되돌릴 수 없습니다.`)) return;
    setError(null);
    setDeletingAreaId(area.id);
    try {
      await adminFetch<void>(`/api/admin/areas/${area.id}`, { method: 'DELETE' });
      await loadAreas();
    } catch (err) {
      setError(message(err));
    } finally {
      setDeletingAreaId(null);
    }
  }

  function toggleArea(id: number, checked: boolean) {
    setAreaIds((prev) => (checked ? [...prev.filter((x) => x !== id), id] : prev.filter((x) => x !== id)));
  }

  return (
    <main className={PAGE}>
      <h1 className={PAGE_TITLE}>상권과 매장</h1>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}

      <section className={CARD}>
        <h2 className={SECTION_TITLE}>상권</h2>
        <ul className="mt-3 flex flex-col divide-y divide-line border-y border-line">
          {areas.map((a) => (
            <li key={a.id} className="flex min-h-12 items-center justify-between gap-3 py-1.5">
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <span className="font-semibold text-ink">{a.name}</span>{' '}
                <span className="font-mono text-label text-ink-2">({a.slug})</span>{' '}
                <span className="text-caption text-ink-3 tabular-nums">
                  {a.centerLat}, {a.centerLng}
                </span>
              </span>{' '}
              <button
                type="button"
                aria-label={`${a.name} 상권 삭제`}
                disabled={deletingAreaId !== null}
                onClick={() => onDeleteArea(a)}
                className={BTN_DANGER_SM}
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={onCreateArea} className="mt-5">
          <h3 className={SUB_TITLE}>상권 등록</h3>
          <div className={`${FORM_GRID} mt-3`}>
            <label className={FIELD}>
              slug{' '}
              <input
                value={areaSlug}
                onChange={(e) => setAreaSlug(e.target.value)}
                required
                disabled={areaSaving}
                className={INPUT}
              />
            </label>
            <label className={FIELD}>
              이름{' '}
              <input
                value={areaName}
                onChange={(e) => setAreaName(e.target.value)}
                required
                disabled={areaSaving}
                className={INPUT}
              />
            </label>
            <label className={FIELD}>
              중심 위도{' '}
              <input
                value={areaLat}
                onChange={(e) => setAreaLat(e.target.value)}
                required
                disabled={areaSaving}
                className={`${INPUT} tabular-nums`}
              />
            </label>
            <label className={FIELD}>
              중심 경도{' '}
              <input
                value={areaLng}
                onChange={(e) => setAreaLng(e.target.value)}
                required
                disabled={areaSaving}
                className={`${INPUT} tabular-nums`}
              />
            </label>
          </div>
          <div className={`${FORM_ACTIONS} mt-4`}>
            <button type="submit" disabled={areaSaving} className={BTN_PRIMARY}>
              상권 등록
            </button>
          </div>
        </form>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className={SECTION_TITLE}>매장</h2>
        <form onSubmit={onCreateStore} noValidate className={CARD}>
          <h3 className={SUB_TITLE}>매장 등록</h3>
          <div className={`${FORM_GRID} mt-3`}>
            <label className={FIELD}>
              이름{' '}
              <input value={name} onChange={(e) => setName(e.target.value)} required disabled={storeSaving} className={INPUT} />
            </label>
            <label className={`${FIELD} lg:col-span-3`}>
              주소{' '}
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                disabled={storeSaving}
                className={INPUT}
              />
            </label>
            <label className={FIELD}>
              위도{' '}
              <input
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                required
                disabled={storeSaving}
                className={`${INPUT} tabular-nums`}
              />
            </label>
            <label className={FIELD}>
              경도{' '}
              <input
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                required
                disabled={storeSaving}
                className={`${INPUT} tabular-nums`}
              />
            </label>
            <label className={`${FIELD} sm:col-span-2`}>
              인스타그램{' '}
              <input
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                disabled={storeSaving}
                className={INPUT}
              />
            </label>
            <label className={`${FIELD} sm:col-span-2`}>
              예약·주문 링크{' '}
              <input
                type="url"
                inputMode="url"
                placeholder="https://"
                value={orderUrl}
                onChange={(e) => setOrderUrl(e.target.value)}
                disabled={storeSaving}
                className={INPUT}
              />
            </label>
          </div>
          <fieldset disabled={storeSaving} className="mt-4 min-w-0 border-0 p-0">
            <legend className={LEGEND}>상권</legend>
            <div className={FIELDSET}>
              {areas.map((a) => (
                <label key={a.id} className={CHECK_LABEL}>
                  <input
                    type="checkbox"
                    checked={areaIds.includes(a.id)}
                    onChange={(e) => toggleArea(a.id, e.target.checked)}
                    className={CHECKBOX}
                  />{' '}
                  {a.name}{' '}
                </label>
              ))}
            </div>
          </fieldset>
          <div className={`${FORM_ACTIONS} mt-4`}>
            <button type="submit" disabled={storeSaving} className={BTN_PRIMARY}>
              매장 등록
            </button>
          </div>
        </form>

        <StoreTable
          stores={stores}
          areas={areas}
          pendingIds={pendingIds}
          onPatch={onPatchStore}
          editingId={editingId}
          editSaving={editSaving}
          onEdit={(id) => {
            setError(null);
            setEditingId(id);
          }}
          onCancelEdit={() => setEditingId(null)}
          onSaveEdit={onSaveEdit}
          onDelete={onDeleteStore}
        />
      </section>
    </main>
  );
}
