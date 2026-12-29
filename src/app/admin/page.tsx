'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { dueLabel, nearPromotionLine, noStoreViewLine, recheckLine, risingUnsurveyedLine } from '@/lib/opsFormat';
import { monthDay } from '@/lib/publicFormat';
import type { DashboardData } from '@/lib/types';
import TableSkeleton from './_ui/TableSkeleton';
import { ALERT, BTN_SECONDARY, CARD, LINK, MUTED, PAGE, PAGE_TITLE, SECTION_TITLE } from './_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

const TILE = `${CARD} flex min-w-0 flex-col items-start gap-3`;
const SUMMARY = 'text-body font-semibold text-ink tabular-nums';

export default function AdminHomePage() {
  // 기한 문구의 기준 시각은 데이터를 받은 때 한 번만 잡는다.
  const [loaded, setLoaded] = useState<{ data: DashboardData; now: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<DashboardData>('/api/admin/dashboard').then(
      (data) => setLoaded({ data, now: new Date().toISOString() }),
      (err) => setError(message(err)),
    );
  }, []);

  return (
    <main className={PAGE}>
      <h1 className={PAGE_TITLE}>오늘 할 일</h1>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}
      {!loaded && !error && <TableSkeleton />}
      {loaded && <Dashboard {...loaded} />}
    </main>
  );
}

function Dashboard({ data, now }: { data: DashboardData; now: string }) {
  const { survey, promotable, nearPromotion, risingUnsurveyed = [], discoveries, searches, noStoreViews } = data;
  const rechecks = data.rechecks?.top ?? [];
  const pendingReports = data.reports?.pending ?? 0;
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:gap-4">
      <section className={TILE}>
        <h2 className={SECTION_TITLE}>조사할 매장</h2>
        <p className={SUMMARY}>
          미조사 {survey.unchecked} · 기한 지남 {survey.overdue}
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
