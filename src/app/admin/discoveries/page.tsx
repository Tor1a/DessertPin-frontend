'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { runNotice } from '@/lib/discovery';
import type { AdminMenu, DiscoveryList } from '@/lib/types';
import EmptyNote from '@/app/_components/EmptyNote';
import TableSkeleton from '../_ui/TableSkeleton';
import {
  ALERT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD,
  FORM_ACTIONS,
  NOTICE,
  PAGE,
  PAGE_TITLE,
  SKELETON,
} from '../_ui/styles';
import DiscoveryTable from './DiscoveryTable';
import { errorText } from './errors';

const POLL_MS = 5000;

export default function AdminDiscoveriesPage() {
  const [list, setList] = useState<DiscoveryList | null>(null);
  const [menus, setMenus] = useState<AdminMenu[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [registered, setRegistered] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    try {
      const [discoveries, allMenus] = await Promise.all([
        adminFetch<DiscoveryList>('/api/admin/discoveries'),
        adminFetch<AdminMenu[]>('/api/admin/menus'),
      ]);
      setList(discoveries);
      setMenus(allMenus);
      return true;
    } catch (err) {
      setError(errorText(err));
      return false;
    }
  }, []);

  useEffect(() => {
    Promise.all([
      adminFetch<DiscoveryList>('/api/admin/discoveries'),
      adminFetch<AdminMenu[]>('/api/admin/menus'),
    ]).then(
      ([discoveries, allMenus]) => {
        setList(discoveries);
        setMenus(allMenus);
      },
      (err) => setError(errorText(err)),
    );
  }, []);

  const running = list?.running === true;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      void load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [running, load]);

  async function onRun() {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    setBusy(true);
    try {
      await adminFetch<void>('/api/admin/discoveries/run', { method: 'POST' });
      setRegistered(null);
      await load();
    } catch (err) {
      setError(errorText(err));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function onReload() {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    setBusy(true);
    try {
      if (await load()) setRegistered(null);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <main className={PAGE}>
      <h1 className={PAGE_TITLE}>새로 발견된 후보</h1>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}
      {registered !== null && (
        <p role="status" className={NOTICE}>
          메뉴를 등록했습니다.{' '}
          <Link href={`/admin/menus/${registered}`} className="underline underline-offset-2">
            등록한 메뉴 보기
          </Link>
        </p>
      )}
      <div className={`${CARD} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="min-w-0">
          {list ? (
            <>
              <p className="text-body font-semibold text-ink tabular-nums">{runNotice(list)}</p>
              {list.lastRun && (
                <p className="mt-0.5 text-caption text-ink-3 tabular-nums">
                  마지막 실행: {new Date(list.lastRun.startedAt).toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' })}
                </p>
              )}
            </>
          ) : (
            !error && <div aria-hidden="true" className={`${SKELETON} h-5 w-64 max-w-full`} />
          )}
        </div>
        <div className={FORM_ACTIONS}>
          <button type="button" disabled={busy || list?.running} onClick={onRun} className={BTN_PRIMARY}>
            지금 실행
          </button>{' '}
          <button type="button" disabled={busy} onClick={onReload} className={BTN_SECONDARY}>
            새로고침
          </button>
        </div>
      </div>
      {!list && !error && <TableSkeleton />}
      {list &&
        (list.items.length === 0 ? (
          <div className={CARD}>
            <EmptyNote title="새로 발견된 후보가 없습니다." compact />
          </div>
        ) : (
          <DiscoveryTable
            items={list.items}
            menus={menus.filter((m) => m.status !== 'ARCHIVED')}
            onChanged={async () => {
              await load();
            }}
            onError={setError}
            onRegistered={setRegistered}
          />
        ))}
    </main>
  );
}
