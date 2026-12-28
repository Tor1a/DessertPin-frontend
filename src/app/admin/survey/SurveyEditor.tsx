import {
  canMarkNewLaunch,
  foundEntry,
  needsEvidence,
  PURCHASE_MODE_LABELS,
  RESULT_LABELS,
  SOURCE_LABELS,
  type Draft,
  type DraftEntry,
} from '@/lib/surveyDraft';
import type { CheckResult, PurchaseMode, SourceType, SurveyData, SurveyStore } from '@/lib/types';
import { RESULT_TONE } from '../_ui/Badges';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CHECK_LABEL,
  CHECKBOX,
  FIELD,
  FORM_ACTIONS,
  HINT,
  INPUT,
  SELECT,
  SUB_TITLE,
} from '../_ui/styles';

const RESULTS: CheckResult[] = ['FOUND', 'NOT_FOUND', 'ENDED', 'INCONCLUSIVE'];
const PURCHASE_MODES = Object.keys(PURCHASE_MODE_LABELS) as PurchaseMode[];
const SOURCES: SourceType[] = ['PUBLIC_POST', 'OWNER_SUBMISSION', 'VISIT'];

type Props = {
  store: SurveyStore;
  menus: SurveyData['menus'];
  draft: Draft;
  saving: boolean;
  onChange: (menuId: number, entry: DraftEntry | null) => void;
  onSave: () => void;
  onCancel: () => void;
};

export default function SurveyEditor({ store, menus, draft, saving, onChange, onSave, onCancel }: Props) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!saving) onSave();
      }}
      className="py-1"
    >
      <h3 className={SUB_TITLE}>{store.name} 조사</h3>
      <fieldset disabled={saving} className="mt-3 flex min-w-0 flex-col gap-3 border-0 p-0">
        {menus.map((menu) => {
          const entry = draft[menu.id];
          const listing = store.listings.find((l) => l.menuId === menu.id);
          const evidence = entry ? needsEvidence(listing, entry.result) : false;
          const launchHintId = `new-launch-hint-${menu.id}`;
          return (
            <div
              key={menu.id}
              role="group"
              aria-label={`${menu.name} 판정`}
              className="rounded-control border border-line bg-surface p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <strong className="mr-1 text-label font-bold text-ink">{menu.name}</strong>{' '}
                {RESULTS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={entry?.result === r}
                    onClick={() =>
                      onChange(
                        menu.id,
                        entry?.result === r ? null : r === 'FOUND' ? { ...entry, ...foundEntry(listing) } : { ...entry, result: r },
                      )
                    }
                    className={`inline-flex h-9 items-center rounded-chip border px-3 text-caption font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      entry?.result === r
                        ? `${RESULT_TONE[r]} ring-2 ring-current/25`
                        : 'border-line-strong bg-surface text-ink-2 hover:bg-sunken'
                    }`}
                  >
                    {RESULT_LABELS[r]}
                  </button>
                ))}
              </div>
              {((entry && evidence) || entry?.result === 'FOUND') && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {entry && evidence && (
                    <>
                      {' '}
                      <label className={FIELD}>
                        {menu.name} 근거 종류{' '}
                        <select
                          value={entry.sourceType ?? ''}
                          onChange={(e) =>
                            onChange(menu.id, { ...entry, sourceType: (e.target.value || undefined) as SourceType | undefined })
                          }
                          className={SELECT}
                        >
                          <option value="">선택</option>
                          {SOURCES.map((s) => (
                            <option key={s} value={s}>
                              {SOURCE_LABELS[s]}
                            </option>
                          ))}
                        </select>
                      </label>
                      {entry.sourceType === 'PUBLIC_POST' && (
                        <>
                          {' '}
                          <label className={FIELD}>
                            {menu.name} 게시물 링크{' '}
                            <input
                              type="url"
                              value={entry.sourceUrl ?? ''}
                              onChange={(e) => onChange(menu.id, { ...entry, sourceUrl: e.target.value })}
                              className={INPUT}
                            />
                          </label>{' '}
                          <label className={FIELD}>
                            {menu.name} 게시일{' '}
                            <input
                              type="date"
                              value={entry.sourcePublishedOn ?? ''}
                              onChange={(e) => onChange(menu.id, { ...entry, sourcePublishedOn: e.target.value })}
                              className={INPUT}
                            />
                          </label>
                        </>
                      )}
                      {canMarkNewLaunch(listing, entry.result) && (
                        <div className="flex flex-col items-start gap-1.5 sm:col-span-2">
                          <label className={CHECK_LABEL}>
                            <input
                              type="checkbox"
                              checked={entry.newLaunch ?? false}
                              onChange={(e) => onChange(menu.id, { ...entry, newLaunch: e.target.checked })}
                              aria-describedby={launchHintId}
                              className={CHECKBOX}
                            />
                            신규 출시 확인
                          </label>
                          <p id={launchHintId} className={HINT}>
                            매장이 이 메뉴를 새로 내놓았다는 근거가 있을 때만 고르세요. 처음 조사했다는 이유만으로 고르지
                            않습니다.
                          </p>
                        </div>
                      )}
                    </>
                  )}
                  {entry?.result === 'FOUND' && (
                    <>
                      {' '}
                      <label className={FIELD}>
                        {menu.name} 구매 방식{' '}
                        <select
                          value={entry.purchaseMode ?? 'UNKNOWN'}
                          onChange={(e) => onChange(menu.id, { ...entry, purchaseMode: e.target.value as PurchaseMode })}
                          className={SELECT}
                        >
                          {PURCHASE_MODES.map((m) => (
                            <option key={m} value={m}>
                              {PURCHASE_MODE_LABELS[m]}
                            </option>
                          ))}
                        </select>
                      </label>{' '}
                      <label className={FIELD}>
                        {menu.name} 판매 조건{' '}
                        <input
                          value={entry.saleNote ?? ''}
                          placeholder="금·토만"
                          onChange={(e) => onChange(menu.id, { ...entry, saleNote: e.target.value })}
                          className={INPUT}
                        />
                      </label>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </fieldset>
      <div className={`${FORM_ACTIONS} mt-4`}>
        <button type="submit" disabled={saving} className={BTN_PRIMARY}>
          저장
        </button>{' '}
        <button type="button" onClick={onCancel} disabled={saving} className={BTN_SECONDARY}>
          취소
        </button>
      </div>
    </form>
  );
}
