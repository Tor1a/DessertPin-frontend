'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { kstDateTime, kstDay } from '@/lib/publicFormat';
import { changeFieldLabel, groupTitle, reportersLine, reportKindLabel, safeLink, selectableStores } from '@/lib/reportAdmin';
import { PURCHASE_MODE_LABELS } from '@/lib/surveyDraft';
import type { AdminReports, AdminStore, ReportGroup, ReportItem } from '@/lib/types';
import EmptyNote from '@/app/_components/EmptyNote';
import TableSkeleton from '../_ui/TableSkeleton';
import {
  ALERT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD,
  FIELD,
  FORM_ACTIONS,
  HINT,
  INPUT,
  LINK,
  PAGE,
  PAGE_TITLE,
  SECTION_TITLE,
  SELECT,
  SUB_TITLE,
} from '../_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

const REPORTS_PATH = '/api/admin/reports';
const REASONS = ['확인 불가', '중복·도배', '대상 아님'];
const CUSTOM_REASON = '직접 입력';

const fetchAll = () =>
  Promise.all([adminFetch<AdminReports>(REPORTS_PATH), adminFetch<AdminStore[]>('/api/admin/stores')]);

type Decision = { action: 'ACCEPT'; storeId?: string } | { action: 'REJECT'; reason: string };

export default function AdminReportsPage() {
  const [reports, setReports] = useState<AdminReports | null>(null);
  const [stores, setStores] = useState<AdminStore[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false); // busy 상태는 다음 렌더 뒤에야 바뀌므로, 같은 틱의 두 번째 클릭은 ref로 막는다.

  const apply = useCallback(([fresh, allStores]: Awaited<ReturnType<typeof fetchAll>>) => {
    setReports(fresh);
    setStores(allStores);
  }, []);

  useEffect(() => {
    fetchAll().then(apply, (err) => setError(message(err)));
    // 새 탭에서 매장을 등록하고 돌아오면 선택 목록에 바로 보이게 다시 읽는다.
    // 실패하면 지금 목록을 그대로 둔다. 처리 오류를 덮어쓰지 않고, 다음에 돌아올 때 다시 시도한다.
    const reloadStores = () => {
      adminFetch<AdminStore[]>('/api/admin/stores').then(setStores, () => {});
    };
    window.addEventListener('focus', reloadStores);
    return () => window.removeEventListener('focus', reloadStores);
  }, [apply]);

  async function decide(key: string, decision: Decision) {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    setBusy(true);
    try {
      await adminFetch<unknown>(`${REPORTS_PATH}/decision`, { method: 'POST', body: { key, ...decision } });
    } catch (err) {
      setError(message(err));
    }
    // 실패해도(이미 처리됨 등) 다시 읽어 낡은 카드를 없앤다. 처리 오류 메시지는 유지한다.
    try {
      apply(await fetchAll());
    } catch (err) {
      setError((current) => current ?? message(err));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <main className={PAGE}>
      <h1 className={PAGE_TITLE}>검수할 제보</h1>
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}
      {!reports && !error && <TableSkeleton />}
      {reports &&
        (reports.pending.length === 0 ? (
          <div className={CARD}>
            <EmptyNote title="검수할 제보가 없습니다." compact />
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {reports.pending.map((group) => (
              <PendingCard
                key={`${group.key}-${group.firstAt}`}
                group={group}
                stores={selectableStores(stores, group.areaId)}
                busy={busy}
                onDecide={(decision) => void decide(group.key, decision)}
              />
            ))}
          </ul>
        ))}
      {reports && (
        <details>
          <summary className={`${SECTION_TITLE} cursor-pointer`}>처리한 제보</summary>
          <div className="mt-3">
            {reports.recent.length === 0 ? (
              <div className={CARD}>
                <EmptyNote title="처리한 제보가 없습니다." compact />
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {reports.recent.map((group) => (
                  <li key={`${group.key}-${group.decidedAt}`} className={CARD}>
                    <GroupSummary group={group} />
                    <p className="mt-2 text-label text-ink [overflow-wrap:anywhere]">
                      <span className="font-bold">{group.status === 'ACCEPTED' ? '승인' : '반려'}</span>
                      {group.decisionReason && ` · ${group.decisionReason}`}
                      {group.decidedAt && <span className="text-ink-3 tabular-nums"> · {kstDateTime(group.decidedAt)}</span>}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      )}
    </main>
  );
}

function GroupSummary({ group }: { group: ReportGroup }) {
  return (
    <>
      <p className={HINT}>
        {reportKindLabel(group.kind)} · {group.menuName}
      </p>
      <h2 className={`${SUB_TITLE} [overflow-wrap:anywhere]`}>{groupTitle(group)}</h2>
      <p className="text-caption text-ink-2 tabular-nums">
        {reportersLine(group)} · 최근 제보 {kstDay(group.lastAt)}
      </p>
    </>
  );
}

type CardProps = {
  group: ReportGroup;
  stores: AdminStore[];
  busy: boolean;
  onDecide: (decision: Decision) => void;
};

function PendingCard({ group, stores, busy, onDecide }: CardProps) {
  const [storeId, setStoreId] = useState('');
  const [choice, setChoice] = useState('');
  const [custom, setCustom] = useState('');
  const needsStore = group.storeId === null;
  // 다시 읽은 목록에서 사라진 매장은 고르지 않은 것으로 본다.
  const selected = stores.some((s) => s.id === storeId) ? storeId : '';
  const reason = (choice === CUSTOM_REASON ? custom : choice).trim();

  function onAccept(e: FormEvent) {
    e.preventDefault();
    onDecide(needsStore ? { action: 'ACCEPT', storeId: selected } : { action: 'ACCEPT' });
  }

  function onReject(e: FormEvent) {
    e.preventDefault();
    if (reason) onDecide({ action: 'REJECT', reason });
  }

  return (
    <li className={CARD}>
      <GroupSummary group={group} />
      <details className="mt-3">
        <summary className="cursor-pointer text-label font-semibold text-ink-2">제보 {group.items.length}건 보기</summary>
        <ul className="mt-2 flex flex-col divide-y divide-line border-y border-line">
          {group.items.map((item) => (
            <ItemLine key={item.id} item={item} />
          ))}
        </ul>
      </details>
      <div className="mt-4 flex flex-col gap-3">
        <form onSubmit={onAccept} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          {needsStore && (
            <>
              <label className={`${FIELD} sm:w-72`}>
                매장{' '}
                <select value={selected} onChange={(e) => setStoreId(e.target.value)} required className={SELECT}>
                  <option value="">선택</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <a
                href={`/admin/stores?name=${encodeURIComponent(group.storeName ?? '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${LINK} flex min-h-11 items-center text-label`}
              >
                매장 등록하러 가기
              </a>
            </>
          )}
          <div className={FORM_ACTIONS}>
            <button type="submit" disabled={busy || (needsStore && selected === '')} className={BTN_PRIMARY}>
              승인
            </button>
          </div>
        </form>
        {needsStore && (
          <p className={HINT}>
            {group.areaId === null
              ? '영업 중인 개인 매장과 체인 지점만 보여요. 새로 등록하면 유형을 개인이나 체인으로 바꿔 주세요.'
              : '이 상권의 영업 중인 개인 매장과 체인 지점만 보여요. 새로 등록할 때 상권을 선택하고 유형을 개인이나 체인으로 바꿔 주세요.'}
          </p>
        )}
        <form onSubmit={onReject} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className={`${FIELD} sm:w-72`}>
            반려 사유{' '}
            <select value={choice} onChange={(e) => setChoice(e.target.value)} required className={SELECT}>
              <option value="">선택</option>
              {[...REASONS, CUSTOM_REASON].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          {choice === CUSTOM_REASON && (
            <label className={`${FIELD} sm:flex-1`}>
              사유 입력{' '}
              <input value={custom} onChange={(e) => setCustom(e.target.value)} required maxLength={200} className={INPUT} />
            </label>
          )}
          <div className={FORM_ACTIONS}>
            <button type="submit" disabled={busy || reason === ''} className={BTN_SECONDARY}>
              반려
            </button>
          </div>
        </form>
      </div>
    </li>
  );
}

function ReportLink({ label, url }: { label: string; url: string }) {
  const href = safeLink(url);
  return (
    <p>
      {label}{' '}
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
          {url}
        </a>
      ) : (
        url
      )}
    </p>
  );
}

function ItemLine({ item }: { item: ReportItem }) {
  return (
    <li className="py-2 text-label text-ink [overflow-wrap:anywhere]">
      <p className="text-caption text-ink-3 tabular-nums">
        접수 {kstDateTime(item.createdAt)}
        {item.seenOn && ` · 목격일 ${item.seenOn}`}
        {item.purchaseMode && ` · ${PURCHASE_MODE_LABELS[item.purchaseMode]}`}
      </p>
      {item.changeField && <p className="font-semibold">{changeFieldLabel(item.changeField)}</p>}
      {item.storeLink && <ReportLink label="매장 링크" url={item.storeLink} />}
      {item.evidenceUrl && <ReportLink label="근거 링크" url={item.evidenceUrl} />}
      {item.note && <p className="whitespace-pre-wrap">{item.note}</p>}
    </li>
  );
}
