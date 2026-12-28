'use client';

import { useRef, useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { photoUploadError } from '@/lib/menuIntro';
import type { AdminMenuDetail } from '@/lib/types';
import {
  ALERT,
  BTN_DANGER,
  BTN_PRIMARY,
  CARD,
  CHECK_LABEL,
  CHECKBOX,
  FIELD,
  FORM_ACTIONS,
  HINT,
  INFO,
  INPUT,
  MUTED,
  SECTION_TITLE,
} from '../../_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

type Props = {
  detail: AdminMenuDetail;
  onChanged: () => Promise<void>;
  onError: (message: null) => void;
};

export default function PhotoSection({ detail, onChanged, onError }: Props) {
  const { photo } = detail;
  const fileRef = useRef<HTMLInputElement>(null);
  const [credit, setCredit] = useState('');
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function clearErrors() {
    onError(null);
    setError(null);
  }

  async function onUpload(e: FormEvent) {
    e.preventDefault();
    if (!rightsConfirmed || busy) return;
    clearErrors();
    const file = fileRef.current?.files?.[0] ?? null;
    const invalid = photoUploadError(file?.size ?? null, credit);
    if (!file || invalid) {
      setError(invalid);
      return;
    }
    const body = new FormData();
    body.set('file', file);
    body.set('credit', credit.trim());
    body.set('rightsConfirmed', 'true');
    setBusy(true);
    try {
      await adminFetch(`/api/admin/menus/${detail.id}/photo`, { method: 'PUT', body });
      if (fileRef.current) fileRef.current.value = '';
      setCredit('');
      setRightsConfirmed(false);
      await onChanged();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  async function onRemove() {
    if (!window.confirm('대표 사진을 삭제할까요? 되돌릴 수 없습니다.')) return;
    clearErrors();
    setBusy(true);
    try {
      await adminFetch(`/api/admin/menus/${detail.id}/photo`, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={onUpload} className={CARD}>
      <h2 className={SECTION_TITLE}>대표 사진</h2>
      <div className="mt-4 flex flex-col gap-3">
        {photo ? (
          <>
            {/* 후보 메뉴의 사진 주소는 공개되지 않아(404) 미리보기를 그리지 않는다. */}
            {detail.status === 'CANDIDATE' ? (
              <p className={INFO}>사진이 등록돼 있습니다. 후보 메뉴의 사진은 유행으로 올린 뒤에 보입니다</p>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo.url}
                alt={`${detail.name} 대표 사진`}
                className="aspect-[4/3] w-full rounded-control border border-line object-cover"
              />
            )}
            <p className="text-caption text-ink-3 [overflow-wrap:anywhere]">사진: {photo.credit}</p>
          </>
        ) : (
          <p className={MUTED}>등록된 사진이 없습니다</p>
        )}
        <label className={FIELD}>
          {photo ? '새 사진' : '사진 파일'}{' '}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={`${INPUT} py-2`}
          />{' '}
          <small className={HINT}>JPG, PNG, WebP, 2MB까지</small>
        </label>
        <label className={FIELD}>
          출처 표기{' '}
          <input value={credit} onChange={(e) => setCredit(e.target.value)} maxLength={40} className={INPUT} />{' '}
          <small className={HINT}>40자까지. 사진 아래에 보입니다</small>
        </label>
        <label className={`${CHECK_LABEL} self-start`}>
          <input
            type="checkbox"
            checked={rightsConfirmed}
            onChange={(e) => setRightsConfirmed(e.target.checked)}
            className={CHECKBOX}
          />
          사용 권한을 확인했습니다
        </label>
        {error && (
          <p role="alert" className={ALERT}>
            {error}
          </p>
        )}
        <div className={FORM_ACTIONS}>
          <button type="submit" disabled={busy || !rightsConfirmed} className={BTN_PRIMARY}>
            업로드
          </button>
          {photo && (
            <button type="button" disabled={busy} onClick={onRemove} className={BTN_DANGER}>
              사진 삭제
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
