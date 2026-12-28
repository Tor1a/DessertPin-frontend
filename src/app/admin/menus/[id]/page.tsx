'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { isDeletable, promotionHint } from '@/lib/menuDetail';
import { NEXT_STATUSES } from '@/lib/menuTransitions';
import { expiryLines, progressLine, progressStatus } from '@/lib/signalProgress';
import type { AdminMenuDetail, MenuStatus } from '@/lib/types';
import { MenuStatusBadge } from '../../_ui/Badges';
import {
  ALERT,
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD,
  FIELD,
  FORM_ACTIONS,
  HINT,
  INFO,
  INPUT,
  MUTED,
  PAGE,
  PAGE_TITLE,
  SECTION_TITLE,
  SKELETON_BASE,
} from '../../_ui/styles';
import ChainSection from './ChainSection';
import CoverageSection from './CoverageSection';
import IntroSection from './IntroSection';
import OriginsSection from './OriginsSection';
import PhotoSection from './PhotoSection';
import SignalsSection from './SignalsSection';
import TermsSection from './TermsSection';
import TrendSection from './TrendSection';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

export default function AdminMenuDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<AdminMenuDetail | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [error, setError] = useState<string | null>(null);
  // 새 단계에 예전 사유가 따라붙지 않도록, 저장된 사유로 입력칸을 채우지 않는다.
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // 다시 불러오기는 상세만 갱신한다. 입력란은 첫 로드와 이름 저장 성공 때만 서버 값으로 맞춘다.
  const reload = useCallback(async (): Promise<AdminMenuDetail | null> => {
    try {
      const d = await adminFetch<AdminMenuDetail>(`/api/admin/menus/${id}`);
      setDetail(d);
      return d;
    } catch (err) {
      setError(message(err));
      return null;
    }
  }, [id]);

  const resetForm = useCallback((d: AdminMenuDetail) => {
    setName(d.name);
    setSlug(d.slug);
  }, []);

  useEffect(() => {
    adminFetch<AdminMenuDetail>(`/api/admin/menus/${id}`).then(
      (d) => {
        setDetail(d);
        resetForm(d);
      },
      (err) => setError(message(err)),
    );
  }, [id, resetForm]);

  const onChanged = useCallback(async () => {
    await reload();
  }, [reload]);

  async function onRename(e: FormEvent) {
    e.preventDefault();
    if (!detail) return;
    const body: { name?: string; slug?: string } = {};
    if (name.trim() !== detail.name) body.name = name.trim();
    if (slug.trim() !== detail.slug) body.slug = slug.trim();
    if (Object.keys(body).length === 0) return;
    setError(null);
    setSaving(true);
    try {
      await adminFetch(`/api/admin/menus/${id}`, { method: 'PATCH', body });
      const d = await reload();
      if (d) resetForm(d);
    } catch (err) {
      setError(message(err));
    } finally {
      setSaving(false);
    }
  }

  async function saveStatus(path: string, body: { status?: MenuStatus; publicReason: string }) {
    setError(null);
    setStatusSaving(true);
    try {
      await adminFetch(path, { method: 'PATCH', body });
      setReason('');
      await reload();
    } catch (err) {
      setError(message(err));
    } finally {
      setStatusSaving(false);
    }
  }

  function onChangeStatus(status: MenuStatus) {
    return saveStatus(`/api/admin/menus/${id}/status`, { status, publicReason: reason.trim() });
  }

  // 빈 값을 저장하면 사유가 지워진다. 지울 사유도 없으면 보낼 것이 없다.
  const canSaveReason =
    detail !== null && detail.status !== 'CANDIDATE' && (reason.trim() !== '' || Boolean(detail.statusReason));

  function onSaveReason(e: FormEvent) {
    e.preventDefault();
    if (!canSaveReason || statusSaving) return;
    return saveStatus(`/api/admin/menus/${id}/status-reason`, { publicReason: reason.trim() });
  }

  async function onDelete() {
    if (!detail || !window.confirm(`'${detail.name}' 메뉴를 삭제할까요? 되돌릴 수 없습니다.`)) return;
    setError(null);
    setDeleting(true);
    try {
      await adminFetch<void>(`/api/admin/menus/${id}`, { method: 'DELETE' });
      router.push('/admin/menus');
    } catch (err) {
      setError(message(err));
      setDeleting(false);
    }
  }

  const hint = detail ? promotionHint(detail) : '';

  return (
    <main className={PAGE}>
      <p>
        <Link
          href="/admin/menus"
          className="-ml-2 inline-flex min-h-11 items-center rounded-control px-2 text-label font-semibold text-ink-2 transition-colors hover:text-ink"
        >
          ← 메뉴 목록
        </Link>
      </p>
      <h1 className={`${PAGE_TITLE} -mt-3`}>메뉴 상세</h1>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}
      {!detail ? (
        !error && (
          <div role="status" className="flex flex-col gap-4">
            <p className={MUTED}>불러오는 중</p>
            <div aria-hidden="true" className={`${SKELETON_BASE} h-40 rounded-card`} />
            <div aria-hidden="true" className={`${SKELETON_BASE} h-56 rounded-card`} />
          </div>
        )
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-2 lg:gap-6">
          <form onSubmit={onRename} className={CARD}>
            <h2 className={SECTION_TITLE}>이름·주소</h2>
            <div className="mt-4 flex flex-col gap-3">
              <label className={FIELD}>
                이름{' '}
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={50}
                  required
                  className={INPUT}
                />
              </label>
              <label className={FIELD}>
                slug{' '}
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  maxLength={60}
                  required
                  className={INPUT}
                />
              </label>
              <div className={FORM_ACTIONS}>
                <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                  저장
                </button>
              </div>
            </div>
          </form>

          <form noValidate onSubmit={onSaveReason} className={CARD}>
            <h2 className={SECTION_TITLE}>상태</h2>
            <p className="mt-3">
              <MenuStatusBadge status={detail.status} />
            </p>
            {detail.statusReason && (
              <p className="mt-3 text-body text-ink-2 [overflow-wrap:anywhere]">현재 공개 사유: {detail.statusReason}</p>
            )}
            {hint && <p className={`${INFO} mt-3`}>{hint}</p>}
            <label className={`${FIELD} mt-4`}>
              공개 사유(선택){' '}
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                // 단계를 바꾸려던 사유가 엔터 한 번에 현재 단계로 저장되지 않게 한다.
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.preventDefault();
                }}
                maxLength={100}
                className={INPUT}
              />{' '}
              <small className={HINT}>
                메뉴 페이지의 단계 옆에 보입니다. 단계를 바꿀 때 함께 저장됩니다
                {detail.statusReason && '. 비운 채 [사유만 저장]을 누르면 사유를 지웁니다'}
              </small>
            </label>
            <div className={`${FORM_ACTIONS} mt-4`}>
              {NEXT_STATUSES[detail.status].map((next) => {
                const promote = next === 'TRENDING' && detail.status === 'CANDIDATE';
                return (
                  <button
                    key={next}
                    type="button"
                    disabled={statusSaving || (detail.status === 'CANDIDATE' && next === 'TRENDING' && !detail.promotable)}
                    onClick={() => onChangeStatus(next)}
                    className={promote ? BTN_PRIMARY : BTN_SECONDARY}
                  >
                    {promote ? '유행으로 올리기' : next}
                  </button>
                );
              })}
              {detail.status !== 'CANDIDATE' && (
                <button type="submit" disabled={statusSaving || !canSaveReason} className={BTN_SECONDARY}>
                  사유만 저장
                </button>
              )}
            </div>
          </form>

          <IntroSection key={`intro-${detail.id}`} detail={detail} onChanged={onChanged} onError={setError} />
          <PhotoSection key={`photo-${detail.id}`} detail={detail} onChanged={onChanged} onError={setError} />
          <TermsSection menuId={detail.id} terms={detail.terms} onChanged={onChanged} onError={setError} />
          <TrendSection menuId={detail.id} trend={detail.trend} onChanged={onChanged} onError={setError} />
          {detail.progress && (
            <section className={`${CARD} lg:col-span-2`}>
              <h2 className={SECTION_TITLE}>근거 현황</h2>
              <p className="mt-3 text-body text-ink">{progressLine(detail.progress)}</p>
              <p className="mt-1 text-label font-semibold text-ink-2">{progressStatus(detail.progress)}</p>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-label text-ink-3 tabular-nums">
                {expiryLines(detail.progress).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          )}
          <OriginsSection origins={detail.origins} />
          {/* 공개 판매 수는 메뉴 단계에 따라 달라지므로 단계가 바뀌면 다시 조회한다. */}
          <CoverageSection key={`coverage-${detail.id}-${detail.status}`} menuId={detail.id} />
          <div className="lg:col-span-2">
            <SignalsSection menuId={detail.id} signals={detail.signals} onChanged={onChanged} onError={setError} />
          </div>
          <div className="lg:col-span-2">
            <ChainSection
              key={`chain-${detail.id}`}
              menuId={detail.id}
              notes={detail.chainNotes}
              onChanged={onChanged}
              onError={setError}
            />
          </div>

          {isDeletable(detail.status) && (
            <section className="rounded-card border border-coral/30 bg-surface p-4 shadow-card lg:col-span-2 lg:p-5">
              <h2 className={SECTION_TITLE}>삭제</h2>
              <div className={`${FORM_ACTIONS} mt-3`}>
                <button type="button" disabled={deleting} onClick={onDelete} className={BTN_DANGER}>
                  메뉴 삭제
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
