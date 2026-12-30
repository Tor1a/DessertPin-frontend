'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { blogRecheckErrorLine, blogRecheckLine, dueLabel, nearPromotionLine, noStoreViewLine, recheckLine, risingUnsurveyedLine } from '@/lib/opsFormat';
import { kstDateTime, monthDay } from '@/lib/publicFormat';
import type { BlogRecheckRun, DashboardData } from '@/lib/types';
import TableSkeleton from './_ui/TableSkeleton';
import { errorText } from './discoveries/errors';
import { ALERT, BTN_PRIMARY, BTN_SECONDARY, CARD, LINK, MUTED, PAGE, PAGE_TITLE, SECTION_TITLE } from './_ui/styles';

const POLL_MS = 3000;

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

const TILE = `${CARD} flex min-w-0 flex-col items-start gap-3`;
const SUMMARY = 'text-body font-semibold text-ink tabular-nums';

export default function AdminHomePage() {
  // 기한 문구의 기준 시각은 데이터를 받은 때 한 번만 잡는다.
  const [loaded, setLoaded] = useState<{ data: DashboardData; now: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      adminFetch<DashboardData>('/api/admin/dashboard').then(
        (data) => {
          setError(null);
          setLoaded({ data, now: new Date().toISOString() });
        },
        (err) => setError(message(err)),
      ),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // 실행 중에는 실행 결과만 다시 읽고, 끝나면 할 일 숫자까지 새로 받는다.
  const running = loaded?.data.blogRecheck?.running === true;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      adminFetch<BlogRecheckRun | undefined>('/api/admin/blog-recheck/runs/latest').then(
        (run) => {
          if (!run) return;
          if (!run.running) void load();
          else setLoaded((prev) => prev && { ...prev, data: { ...prev.data, blogRecheck: run } });
        },
        () => {}, // 다음 차례에 다시 읽는다.
      );
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [running, load]);

  return (
    <main className={PAGE}>
      <h1 className={PAGE_TITLE}>오늘 할 일</h1>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}
      {!loaded && !error && <TableSkeleton />}
      {loaded && <Dashboard {...loaded} reload={load} />}
    </main>
  );
}

function Dashboard({ data, now, reload }: { data: DashboardData; now: string; reload: () => Promise<void> }) {
  const { survey, promotable, nearPromotion, risingUnsurveyed = [], discoveries, searches, noStoreViews } = data;
  const rechecks = data.rechecks?.top ?? [];
  const pendingReports = data.reports?.pending ?? 0;
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:gap-4">
      <section className={TILE}>
        <h2 className={SECTION_TITLE}>조사할 매장</h2>
        <p className={SUMMARY}>
          할 일 {survey.todo}
        </p>
        {survey.top.length > 0 && (
          <ul className="flex w-full flex-col gap-1.5">
            {survey.top.map((store) => (
              <li key={store.storeId} className="flex items-baseline justify-between gap-3 text-body text-ink">
                <span className="min-w-0 [overflow-wrap:anywhere]">{store.name}</span>
                <span className="shrink-0 text-label text-ink-2 tabular-nums">
                  {dueLabel(store.lastCheckedAt, store.dueAt, now)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link href="/admin/survey" className={`${BTN_SECONDARY} mt-auto`}>
          조사하러 가기
        </Link>
      </section>

      <BlogRecheckCard run={data.blogRecheck} reload={reload} />

      <section className={TILE}>
        <h2 className={SECTION_TITLE}>제보 재확인</h2>
        {rechecks.length === 0 ? (
          <p className={MUTED}>재확인할 제보가 없어요</p>
        ) : (
          <ul className="flex w-full flex-col gap-1.5">
            {rechecks.map((r) => (
              <li key={`${r.storeId}/${r.menuName}/${r.kind}/${r.requestedAt}`} className="text-body text-ink [overflow-wrap:anywhere]">
                {recheckLine(r)}
              </li>
            ))}
          </ul>
        )}
      </section>

      {pendingReports > 0 && (
        <section className={TILE}>
          <h2 className={SECTION_TITLE}>
            <Link href="/admin/reports" className={LINK}>
              검수할 제보 {pendingReports}건
            </Link>
          </h2>
        </section>
      )}

      <section className={TILE}>
        <h2 className={SECTION_TITLE}>승격 검토</h2>
        {promotable.length === 0 ? (
          <p className={MUTED}>승격 가능한 후보가 없어요</p>
        ) : (
          <>
            <p className={SUMMARY}>승격 가능한 후보 {promotable.length}</p>
            <ul className="flex w-full flex-col gap-1.5">
              {promotable.map((menu) => (
                <li key={menu.id} className="text-body [overflow-wrap:anywhere]">
                  <Link href={`/admin/menus/${menu.id}`} className={LINK}>
                    {menu.name}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className={TILE}>
        <h2 className={SECTION_TITLE}>새 후보</h2>
        <p className={SUMMARY}>검토 대기 단어 {discoveries.pending}</p>
        <Link href="/admin/discoveries" className={`${BTN_SECONDARY} mt-auto`}>
          새 후보 보기
        </Link>
      </section>

      <section className={TILE}>
        <h2 className={SECTION_TITLE}>찾지 못한 검색어</h2>
        <p className={SUMMARY}>
          최근 30일 {searches.unmatched}개 · 그중 후보와 겹침 {searches.withCandidates}
        </p>
        <Link href="/admin/searches" className={`${BTN_SECONDARY} mt-auto`}>
          검색어 보기
        </Link>
      </section>

      <section className={`${TILE} md:col-span-2`}>
        <h2 className={SECTION_TITLE}>승격 임박</h2>
        {nearPromotion.length === 0 ? (
          <p className={MUTED}>승격이 가까운 후보가 없어요</p>
        ) : (
          <ul className="flex w-full flex-col gap-1.5">
            {nearPromotion.map((menu) => (
              <li key={menu.id} className="text-body tabular-nums [overflow-wrap:anywhere]">
                <Link href={`/admin/menus/${menu.id}`} className={LINK}>
                  {nearPromotionLine(menu)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${TILE} md:col-span-2`}>
        <h2 className={SECTION_TITLE}>급상승인데 조사 안 된 메뉴</h2>
        {risingUnsurveyed.length === 0 ? (
          <p className={MUTED}>급상승인데 조사 안 된 메뉴가 없어요</p>
        ) : (
          <ul className="flex w-full flex-col gap-1.5">
            {risingUnsurveyed.map((menu) => (
              <li key={menu.id} className="text-body tabular-nums [overflow-wrap:anywhere]">
                <Link href={`/admin/menus/${menu.id}`} className={LINK}>
                  {risingUnsurveyedLine(menu)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${TILE} md:col-span-2`}>
        <h2 className={SECTION_TITLE}>판매처 없는 동네</h2>
        {/* 기록 시작일은 조회 기록의 것이다. 요청만 있는 목록 위에는 "기록이 없어요"를 쓰지 않는다. */}
        {(noStoreViews.recordingSince || noStoreViews.top.length === 0) && (
          <p className={MUTED}>
            {noStoreViews.recordingSince ? `${monthDay(noStoreViews.recordingSince)}부터 기록` : '아직 기록이 없어요'}
          </p>
        )}
        {noStoreViews.top.length === 0 ? (
          <p className={MUTED}>판매처 없는 동네 요청·조회가 없어요</p>
        ) : (
          <ul className="flex w-full flex-col gap-1.5">
            {noStoreViews.top.map((view) => (
              <li key={`${view.areaSlug}/${view.menuSlug}`} className="text-body tabular-nums [overflow-wrap:anywhere]">
                <Link href={`/${view.areaSlug}/${view.menuSlug}`} className={LINK}>
                  {noStoreViewLine(view)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function BlogRecheckCard({ run, reload }: { run: BlogRecheckRun | null; reload: () => Promise<void> }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  async function onRun() {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    setBusy(true);
    try {
      await adminFetch<void>('/api/admin/blog-recheck/run', { method: 'POST' });
      await reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const runError = blogRecheckErrorLine(run?.error ?? null);
  return (
    <section className={TILE}>
      <h2 className={SECTION_TITLE}>블로그 자동 재확인</h2>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}
      {!run ? (
        <p className={MUTED}>아직 실행 기록이 없어요</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          <p className="text-caption text-ink-3 tabular-nums">{kstDateTime(run.startedAt)}</p>
          <p className={SUMMARY}>{blogRecheckLine(run)}</p>
          {run.quotaHit && <p className={MUTED}>검색 한도에 걸려 일찍 멈췄어요</p>}
          {runError && <p className={MUTED}>{runError}</p>}
          {run.running && (
            <p role="status" className={MUTED}>
              실행 중…
            </p>
          )}
        </div>
      )}
      <button type="button" disabled={busy || run?.running} onClick={onRun} className={`${BTN_PRIMARY} mt-auto`}>
        지금 실행
      </button>
    </section>
  );
}
