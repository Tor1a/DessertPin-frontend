'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AdminApiError, adminFetch } from '@/lib/adminFetch';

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
    <main>
      <h1>관리자 로그인</h1>
      <form onSubmit={onSubmit}>
        <p>
          <label>
            아이디{' '}
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          </label>
        </p>
        <p>
          <label>
            비밀번호{' '}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
        </p>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>
          로그인
        </button>
      </form>
    </main>
  );
}
