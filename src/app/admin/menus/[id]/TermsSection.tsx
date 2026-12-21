'use client';

import { useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { RELATION_LABELS } from '@/lib/menuDetail';
import type { MenuTerm, TermRelation } from '@/lib/types';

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
    <section>
      <h2>검색어(표기)</h2>
      <ul>
        {terms.map((t) => (
          <li key={t.id}>
            {t.term} ({RELATION_LABELS[t.relation]}){' '}
            <button type="button" disabled={removingId === t.id} onClick={() => onRemove(t.id)}>
              삭제
            </button>
          </li>
        ))}
        {terms.length === 0 && <li>등록된 표기가 없습니다</li>}
      </ul>
      <form onSubmit={onAdd}>
        <label>
          단어 <input value={term} onChange={(e) => setTerm(e.target.value)} maxLength={50} required />
        </label>{' '}
        <label>
          관계{' '}
          <select value={relation} onChange={(e) => setRelation(e.target.value as TermRelation)}>
            {(Object.keys(RELATION_LABELS) as TermRelation[]).map((r) => (
              <option key={r} value={r}>
                {RELATION_LABELS[r]}
              </option>
            ))}
          </select>
        </label>{' '}
        <button type="submit" disabled={saving}>
          추가
        </button>
      </form>
    </section>
  );
}
