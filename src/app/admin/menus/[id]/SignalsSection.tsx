'use client';

import { useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { isExcluded, parseSignalForm, SIGNAL_LABELS, standingLabel } from '@/lib/menuDetail';
import type { MenuSignal, SignalType } from '@/lib/types';
import { StandingBadge } from '../../_ui/Badges';
import {
  ALERT,
  BTN_DANGER_SM,
  BTN_PRIMARY,
  CARD,
  FIELD,
  FORM_ACTIONS,
  HINT,
  INPUT,
  LINK,
  MUTED,
  NUM,
  SECTION_TITLE,
  SELECT,
  SUB_TITLE,
  TABLE,
} from '../../_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

type Props = {
  menuId: number;
  signals: MenuSignal[];
  onChanged: () => Promise<void>;
  onError: (message: null) => void;
};

export default function SignalsSection({ menuId, signals, onChanged, onError }: Props) {
  const [signalType, setSignalType] = useState<SignalType>('EXTERNAL_DEMAND');
  const [sourceKey, setSourceKey] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [note, setNote] = useState('');
  const [observedOn, setObservedOn] = useState('');
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  // 이 섹션의 오류는 양식 옆에서만 알린다. onError는 페이지 위의 이전 오류를 지울 때만 쓴다.
  const [error, setError] = useState<string | null>(null);

  function clearErrors() {
    onError(null);
    setError(null);
  }

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    clearErrors();
    // 날짜 경계는 한국 시간 기준이다(서버로 보내는 시각도 +09:00).
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
    const parsed = parseSignalForm({ signalType, sourceKey, evidenceUrl, note, observedOn }, today);
    if (!parsed.ok) {
      setError(parsed.message);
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
      setError(message(err));
    } finally {
      setSaving(false);
    }
  }

  async function onRemove(signalId: number) {
    clearErrors();
    setRemovingId(signalId);
    try {
      await adminFetch(`/api/admin/menus/${menuId}/signals/${signalId}`, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      setError(message(err));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className={CARD}>
      <h2 className={SECTION_TITLE}>신호</h2>
      <div className="mt-3 overflow-x-auto rounded-control border border-line">
        <table className={TABLE}>
          <thead>
            <tr>
              <th>종류</th>
              <th>출처</th>
              <th>링크</th>
              <th>메모</th>
              <th>판정</th>
              <th className="text-right">처음 올라온 날짜</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {/* 칸마다 글자색이 있어, 빠진 신호는 행에서 자손 선택자로 덮어 흐리게 한다. */}
            {signals.map((s) => (
              <tr key={s.id} className={isExcluded(s) ? '[&_a]:text-ink-3 [&_td]:text-ink-3' : undefined}>
                <td className="whitespace-nowrap">
                  <span className="mr-2 text-caption text-ink-3 tabular-nums">#{s.id}</span>
                  {SIGNAL_LABELS[s.signalType]}
                </td>
                <td className="min-w-32 text-ink-2 [overflow-wrap:anywhere]">{s.sourceKey ?? ''}</td>
                <td>
                  {s.evidenceUrl && (
                    <a href={s.evidenceUrl} target="_blank" rel="noreferrer" className={LINK}>
                      링크
                    </a>
                  )}
                </td>
                <td className="min-w-40 text-ink-2 [overflow-wrap:anywhere]">{s.note ?? ''}</td>
                <td>
                  <StandingBadge excluded={isExcluded(s)}>{standingLabel(s)}</StandingBadge>
                </td>
                <td className={NUM}>
                  {new Date(s.observedAt).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })}
                </td>
                <td className="text-right">
                  <button
                    type="button"
                    disabled={removingId === s.id}
                    onClick={() => onRemove(s.id)}
                    className={BTN_DANGER_SM}
                  >
                    삭제
                  </button>
                </td>
              </tr>
            ))}
            {signals.length === 0 && (
              <tr data-detail="">
                <td colSpan={7} className={MUTED}>
                  기록된 신호가 없습니다
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <form onSubmit={onAdd} className="mt-5 border-t border-line pt-4">
        <h3 className={SUB_TITLE}>신호 추가</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className={FIELD}>
            종류{' '}
            <select
              value={signalType}
              onChange={(e) => setSignalType(e.target.value as SignalType)}
              className={SELECT}
            >
              {(Object.keys(SIGNAL_LABELS) as SignalType[]).map((t) => (
                <option key={t} value={t}>
                  {SIGNAL_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label className={FIELD}>
            출처{' '}
            <input value={sourceKey} onChange={(e) => setSourceKey(e.target.value)} maxLength={200} className={INPUT} />{' '}
            <small className={HINT}>계정명 또는 게시물 ID (같은 근거는 한 번만 셉니다). 매장 출시는 조사 화면의 [신규 출시 확인]으로 기록하세요</small>
          </label>
          <label className={FIELD}>
            링크{' '}
            <input
              value={evidenceUrl}
              onChange={(e) => setEvidenceUrl(e.target.value)}
              maxLength={2000}
              className={INPUT}
            />
          </label>
          <label className={FIELD}>
            메모 <input value={note} onChange={(e) => setNote(e.target.value)} className={INPUT} />
          </label>
          <label className={FIELD}>
            처음 올라온 날짜{' '}
            <input type="date" value={observedOn} onChange={(e) => setObservedOn(e.target.value)} className={INPUT} />{' '}
            <small className={HINT}>게시물·판매가 처음 보인 날 (확인한 날 아님). 유효기간(공급 60일, 그 밖 30일)은 이 날짜부터 셉니다</small>
          </label>
        </div>
        {error && (
          <p role="alert" className={`${ALERT} mt-4`}>
            {error}
          </p>
        )}
        <div className={`${FORM_ACTIONS} mt-4`}>
          <button type="submit" disabled={saving} className={BTN_PRIMARY}>
            추가
          </button>
        </div>
      </form>
    </section>
  );
}
