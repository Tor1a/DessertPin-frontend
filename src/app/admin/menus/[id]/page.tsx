'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { isDeletable, promotionHint } from '@/lib/menuDetail';
import { NEXT_STATUSES } from '@/lib/menuTransitions';
import type { AdminMenuDetail, MenuStatus } from '@/lib/types';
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

  async function onChangeStatus(status: MenuStatus) {
    setError(null);
    setStatusSaving(true);
    try {
      await adminFetch(`/api/admin/menus/${id}/status`, { method: 'PATCH', body: { status } });
      await reload();
    } catch (err) {
      setError(message(err));
    } finally {
      setStatusSaving(false);
    }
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
    <main>
      <p>
        <Link href="/admin/menus">← 메뉴 목록</Link>
      </p>
      <h1>메뉴 상세</h1>
      {error && <p role="alert">{error}</p>}
      {!detail ? (
        !error && <p>불러오는 중</p>
      ) : (
        <>
          <form onSubmit={onRename}>
            <h2>이름·주소</h2>
            <label>
              이름 <input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} required />
            </label>{' '}
            <label>
              slug <input value={slug} onChange={(e) => setSlug(e.target.value)} maxLength={60} required />
            </label>{' '}
            <button type="submit" disabled={saving}>
              저장
            </button>
          </form>

          <section>
            <h2>상태</h2>
            <p>{detail.status}</p>
            {hint && <p>{hint}</p>}
            {NEXT_STATUSES[detail.status].map((next) => (
              <button
                key={next}
                type="button"
                disabled={statusSaving || (detail.status === 'CANDIDATE' && next === 'TRENDING' && !detail.promotable)}
                onClick={() => onChangeStatus(next)}
              >
                {next === 'TRENDING' && detail.status === 'CANDIDATE' ? '유행으로 올리기' : next}
              </button>
            ))}
          </section>

          <TermsSection menuId={detail.id} terms={detail.terms} onChanged={onChanged} onError={setError} />
          <TrendSection menuId={detail.id} trend={detail.trend} onChanged={onChanged} onError={setError} />
          <SignalsSection menuId={detail.id} signals={detail.signals} onChanged={onChanged} onError={setError} />

          {isDeletable(detail.status) && (
            <section>
              <h2>삭제</h2>
              <button type="button" disabled={deleting} onClick={onDelete}>
                메뉴 삭제
              </button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
