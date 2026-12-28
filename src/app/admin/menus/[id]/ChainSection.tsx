'use client';

import { useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import {
  CHAIN_BRAND_MAX,
  CHAIN_MATCH_LABELS,
  CHAIN_PRODUCT_MAX,
  chainNoteLine,
  trimChainForm,
  validateChainForm,
  type ChainForm,
} from '@/lib/chainNotes';
import { safeOrderUrl } from '@/lib/purchaseGuide';
import type { AdminChainNote, ChainMatchType } from '@/lib/types';
import {
  ALERT,
  BTN_DANGER_SM,
  BTN_PRIMARY,
  BTN_SECONDARY,
  BTN_SECONDARY_SM,
  CARD,
  FIELD,
  FORM_ACTIONS,
  HINT,
  INPUT,
  LINK,
  MUTED,
  SECTION_TITLE,
  SELECT,
  SUB_TITLE,
} from '../../_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

const EMPTY: ChainForm = { brandName: '', productName: '', matchType: 'SIMILAR', checkedOn: '', sourceUrl: '' };

type Props = {
  menuId: number;
  notes: AdminChainNote[];
  onChanged: () => Promise<void>;
  onError: (message: null) => void;
};

export default function ChainSection({ menuId, notes, onChanged, onError }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const base = `/api/admin/menus/${menuId}/chain-notes`;

  function clearErrors() {
    onError(null);
    setRemoveError(null);
  }

  async function onRemove(note: AdminChainNote) {
    if (!window.confirm(`'${note.brandName}' 판매 정보를 삭제할까요? 되돌릴 수 없습니다.`)) return;
    clearErrors();
    setRemovingId(note.id);
    try {
      await adminFetch(`${base}/${note.id}`, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      setRemoveError(message(err));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className={CARD}>
      <h2 className={SECTION_TITLE}>체인·편의점 판매</h2>
      <ul className="mt-3 flex flex-col divide-y divide-line border-y border-line">
        {notes.map((n) => (
          <li key={n.id} className="py-2">
            {editingId === n.id ? (
              <ChainNoteForm
                title={`${n.brandName} 수정`}
                initial={{
                  brandName: n.brandName,
                  productName: n.productName ?? '',
                  matchType: n.matchType,
                  checkedOn: n.checkedOn,
                  sourceUrl: n.sourceUrl,
                }}
                submitLabel="저장"
                onStart={clearErrors}
                onSubmit={async (body) => {
                  await adminFetch(`${base}/${n.id}`, { method: 'PUT', body });
                  await onChanged();
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <span className="min-w-0 text-body text-ink [overflow-wrap:anywhere]">
                  {chainNoteLine(n)}
                  {safeOrderUrl(n.sourceUrl) && (
                    <>
                      {' · '}
                      <a href={n.sourceUrl} target="_blank" rel="noreferrer" className={LINK}>
                        출처
                      </a>
                    </>
                  )}
                </span>
                <span className="flex gap-2">
                  <button
                    type="button"
                    disabled={removingId === n.id}
                    onClick={() => setEditingId(n.id)}
                    className={BTN_SECONDARY_SM}
                  >
                    수정
                  </button>
                  <button
                    type="button"
                    disabled={removingId === n.id}
                    onClick={() => onRemove(n)}
                    className={BTN_DANGER_SM}
                  >
                    삭제
                  </button>
                </span>
              </div>
            )}
          </li>
        ))}
        {notes.length === 0 && <li className={`${MUTED} py-3`}>등록된 판매 정보가 없습니다</li>}
      </ul>
      {removeError && (
        <p role="alert" className={`${ALERT} mt-4`}>
          {removeError}
        </p>
      )}
      <div className="mt-5">
        <ChainNoteForm
          title="판매 정보 추가"
          initial={EMPTY}
          submitLabel="추가"
          onStart={clearErrors}
          onSubmit={async (body) => {
            await adminFetch(base, { method: 'POST', body });
            await onChanged();
          }}
        />
      </div>
    </section>
  );
}

type FormProps = {
  title: string;
  initial: ChainForm;
  submitLabel: string;
  onStart: () => void;
  onSubmit: (body: ChainForm) => Promise<void>;
  onCancel?: () => void;
};

// 추가와 수정이 함께 쓴다. 추가 폼은 저장에 성공하면 비운다.
function ChainNoteForm({ title, initial, submitLabel, onStart, onSubmit, onCancel }: FormProps) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof ChainForm>(key: K, value: ChainForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    onStart();
    setError(null);
    const invalid = validateChainForm(form);
    if (invalid) {
      setError(invalid);
      return;
    }
    setSaving(true);
    try {
      await onSubmit(trimChainForm(form));
      setForm(initial);
    } catch (err) {
      setError(message(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate onSubmit={submit}>
      <h3 className={SUB_TITLE}>{title}</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <label className={FIELD}>
          브랜드{' '}
          <input
            value={form.brandName}
            onChange={(e) => set('brandName', e.target.value)}
            maxLength={CHAIN_BRAND_MAX}
            className={INPUT}
          />
        </label>
        <label className={FIELD}>
          제품명{' '}
          <input
            value={form.productName}
            onChange={(e) => set('productName', e.target.value)}
            maxLength={CHAIN_PRODUCT_MAX}
            className={INPUT}
          />
        </label>
        <label className={FIELD}>
          구분{' '}
          <select
            value={form.matchType}
            onChange={(e) => set('matchType', e.target.value as ChainMatchType)}
            className={SELECT}
          >
            {(Object.keys(CHAIN_MATCH_LABELS) as ChainMatchType[]).map((t) => (
              <option key={t} value={t}>
                {CHAIN_MATCH_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <label className={FIELD}>
          확인일{' '}
          <input
            type="date"
            value={form.checkedOn}
            onChange={(e) => set('checkedOn', e.target.value)}
            className={INPUT}
          />{' '}
          <small className={HINT}>판매를 확인한 날. 미래 날짜는 저장되지 않습니다</small>
        </label>
        <label className={`${FIELD} xl:col-span-2`}>
          출처 URL{' '}
          <input
            type="url"
            value={form.sourceUrl}
            onChange={(e) => set('sourceUrl', e.target.value)}
            maxLength={2000}
            className={INPUT}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className={`${ALERT} mt-4`}>
          {error}
        </p>
      )}
      <div className={`${FORM_ACTIONS} mt-4`}>
        <button type="submit" disabled={saving} className={BTN_PRIMARY}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" disabled={saving} onClick={onCancel} className={BTN_SECONDARY}>
            취소
          </button>
        )}
      </div>
    </form>
  );
}
