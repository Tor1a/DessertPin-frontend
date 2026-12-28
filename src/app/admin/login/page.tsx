'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { PinIcon } from '@/app/explore/_components/icons';
import { AdminApiError, adminFetch } from '@/lib/adminFetch';
import { ALERT, BTN_PRIMARY, CARD_BASE, FIELD, INPUT } from '../_ui/styles';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await adminFetch<void>('/api/admin/login', { method: 'POST', body: { username, password } });
      router.push('/admin/menus');
    } catch (err) {
      if (err instanceof AdminApiError && err.code === 'BAD_CREDENTIALS') {
        setError('아이디 또는 비밀번호가 맞지 않습니다');
      } else {
        setError(err instanceof Error ? err.message : '로그인에 실패했습니다');
      }
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-[400px]">
        <p className="mb-6 flex items-center justify-center gap-2">
          <span className="grid size-9 place-items-center rounded-[11px] bg-coral text-white">
            <PinIcon size={20} strokeWidth={2.2} />
          </span>
          <span className="text-title font-extrabold tracking-[-0.04em] text-ink">디저트핀</span>
        </p>
        <div className={`${CARD_BASE} p-6 lg:p-8`}>
          <h1 className="text-title font-extrabold text-ink">관리자 로그인</h1>
          <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
            <label className={FIELD}>
              아이디
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                className={INPUT}
              />
            </label>
            <label className={FIELD}>
              비밀번호
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                className={INPUT}
              />
            </label>
            {error && (
              <p role="alert" className={ALERT}>
                {error}
              </p>
            )}
            <button type="submit" disabled={submitting} className={`${BTN_PRIMARY} mt-2 w-full`}>
              로그인
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
