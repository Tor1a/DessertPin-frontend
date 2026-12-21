'use client';

import { useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { parseSignalForm, SIGNAL_LABELS } from '@/lib/menuDetail';
import type { MenuSignal, SignalType } from '@/lib/types';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

type Props = {
  menuId: number;
  signals: MenuSignal[];
  onChanged: () => Promise<void>;
  onError: (message: string | null) => void;
};

export default function SignalsSection({ menuId, signals, onChanged, onError }: Props) {
  const [signalType, setSignalType] = useState<SignalType>('EXTERNAL_DEMAND');
  const [sourceKey, setSourceKey] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [note, setNote] = useState('');
  const [observedOn, setObservedOn] = useState('');
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    onError(null);
    // 날짜 경계는 한국 시간 기준이다(서버로 보내는 시각도 +09:00).
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
    const parsed = parseSignalForm({ signalType, sourceKey, evidenceUrl, note, observedOn }, today);
    if (!parsed.ok) {
      onError(parsed.message);
      return;
    }
    setSaving(true);
    try {
      await adminFetch(`/api/admin/menus/${menuId}/signals`, { method: 'POST', body: parsed.value });
      setSourceKey('');
      setEvidenceUrl('');
      setNote('');
      setObservedOn('');
      await onChanged();
    } catch (err) {
      onError(message(err));
    } finally {
      setSaving(false);
    }
  }

  async function onRemove(signalId: number) {
    onError(null);
    setRemovingId(signalId);
    try {
      await adminFetch(`/api/admin/menus/${menuId}/signals/${signalId}`, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      onError(message(err));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section>
      <h2>신호</h2>
      <table>
        <thead>
          <tr>
            <th>종류</th>
            <th>출처</th>
            <th>링크</th>
            <th>메모</th>
            <th>처음 올라온 날짜</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {signals.map((s) => (
            <tr key={s.id}>
              <td>{SIGNAL_LABELS[s.signalType]}</td>
              <td>{s.sourceKey ?? ''}</td>
              <td>
                {s.evidenceUrl && (
                  <a href={s.evidenceUrl} target="_blank" rel="noreferrer">
                    링크
                  </a>
                )}
              </td>
              <td>{s.note ?? ''}</td>
              <td>{new Date(s.observedAt).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })}</td>
              <td>
                <button type="button" disabled={removingId === s.id} onClick={() => onRemove(s.id)}>
                  삭제
                </button>
              </td>
            </tr>
          ))}
          {signals.length === 0 && (
            <tr>
              <td colSpan={6}>기록된 신호가 없습니다</td>
            </tr>
          )}
        </tbody>
      </table>
      <form onSubmit={onAdd}>
        <h3>신호 추가</h3>
        <label>
          종류{' '}
          <select value={signalType} onChange={(e) => setSignalType(e.target.value as SignalType)}>
            {(Object.keys(SIGNAL_LABELS) as SignalType[]).map((t) => (
              <option key={t} value={t}>
                {SIGNAL_LABELS[t]}
              </option>
            ))}
          </select>
        </label>{' '}
        <label>
          출처 <input value={sourceKey} onChange={(e) => setSourceKey(e.target.value)} maxLength={200} />{' '}
          <small>계정명 또는 게시물 ID (같은 게시물은 같은 값으로)</small>
        </label>{' '}
        <label>
          링크 <input value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} maxLength={2000} />
        </label>{' '}
        <label>
          메모 <input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>{' '}
        <label>
          처음 올라온 날짜{' '}
          <input type="date" value={observedOn} onChange={(e) => setObservedOn(e.target.value)} />{' '}
          <small>게시물·판매가 처음 보인 날 (확인한 날 아님)</small>
        </label>{' '}
        <button type="submit" disabled={saving}>
          추가
        </button>
      </form>
    </section>
  );
}
