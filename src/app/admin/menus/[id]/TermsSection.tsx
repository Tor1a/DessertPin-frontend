'use client';

import { useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { RELATION_LABELS } from '@/lib/menuDetail';
import type { MenuTerm, TermRelation } from '@/lib/types';
import { BTN_DANGER_SM, BTN_PRIMARY, CARD, FIELD, INPUT, MUTED, SECTION_TITLE, SELECT } from '../../_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

type Props = {
  menuId: number;
  terms: MenuTerm[];
  onChanged: () => Promise<void>;
  onError: (message: string | null) => void;
};

export default function TermsSection({ menuId, terms, onChanged, onError }: Props) {
  const [term, setTerm] = useState('');
  const [relation, setRelation] = useState<TermRelation>('ALIAS');
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    onError(null);
    setSaving(true);
    try {
      await adminFetch(`/api/admin/menus/${menuId}/terms`, { method: 'POST', body: { term, relation } });
      setTerm('');
      await onChanged();
    } catch (err) {
      onError(message(err));
    } finally {
      setSaving(false);
    }
  }

  async function onRemove(termId: number) {
    onError(null);
    setRemovingId(termId);
    try {
      await adminFetch(`/api/admin/menus/${menuId}/terms/${termId}`, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      onError(message(err));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className={CARD}>
      <h2 className={SECTION_TITLE}>검색어(표기)</h2>
      <ul className="mt-3 flex flex-col divide-y divide-line border-y border-line">
        {terms.map((t) => (
          <li key={t.id} className="flex min-h-12 items-center justify-between gap-3 py-1.5">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="font-semibold text-ink">{t.term}</span>{' '}
              <span className="text-caption text-ink-3">({RELATION_LABELS[t.relation]})</span>
            </span>{' '}
            <button
              type="button"
              disabled={removingId === t.id}
              onClick={() => onRemove(t.id)}
              className={BTN_DANGER_SM}
            >
              삭제
            </button>
          </li>
        ))}
        {terms.length === 0 && <li className={`${MUTED} py-3`}>등록된 표기가 없습니다</li>}
      </ul>
      <form onSubmit={onAdd} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className={`${FIELD} sm:flex-1`}>
          단어{' '}
          <input value={term} onChange={(e) => setTerm(e.target.value)} maxLength={50} required className={INPUT} />
        </label>
        <label className={`${FIELD} sm:w-36`}>
          관계{' '}
          <select
            value={relation}
            onChange={(e) => setRelation(e.target.value as TermRelation)}
            className={SELECT}
          >
            {(Object.keys(RELATION_LABELS) as TermRelation[]).map((r) => (
              <option key={r} value={r}>
                {RELATION_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={saving} className={`${BTN_PRIMARY} self-start sm:self-auto`}>
          추가
        </button>
      </form>
    </section>
  );
}
