import { dueLabel } from '@/lib/opsFormat';
import { entryProgress, RESULT_LABELS, toggleResult, type Draft, type DraftEntry } from '@/lib/surveyDraft';
import type { SurveyData, SurveyStore } from '@/lib/types';
import { RESULT_TONE } from '../_ui/Badges';
import { ALERT, BTN_PRIMARY, BTN_SECONDARY, CARD, HINT, SUB_TITLE } from '../_ui/styles';
import { EntryFields, RESULTS } from './SurveyEditor';

type Props = {
  stores: SurveyStore[];
  menus: SurveyData['menus'];
  loadedAt: string;
  openId: string | null;
  draft: Draft;
  saving: boolean;
  error: string | null;
  onOpen: (storeId: string) => void;
  onChange: (menuId: number, entry: DraftEntry | null) => void;
  onSave: (storeId: string) => void;
  onCancel: () => void;
};

// 휴대폰(sm 미만)에서 표 대신 보여 주는 매장 카드. 표처럼 한 번에 한 매장만 편집한다.
export default function SurveyCards({
  stores,
  menus,
  loadedAt,
  openId,
  draft,
  saving,
  error,
  onOpen,
  onChange,
  onSave,
  onCancel,
}: Props) {
  return (
    <ul className="flex flex-col gap-3 sm:hidden">
      {stores.map((store) => {
        const due = dueLabel(store.lastCheckedAt, store.dueAt, loadedAt);
        const open = openId === store.id;
        return (
          <li key={store.id} className={CARD}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className={`${SUB_TITLE} [overflow-wrap:anywhere]`}>{store.name}</h2>
                <p className={due.endsWith('지남') ? 'text-caption font-bold text-coral-ink' : HINT}>
                  조사 기한 {due}
                </p>
              </div>
              {!open && (
                <button
                  type="button"
                  disabled={saving || openId !== null}
                  aria-label={`${store.name} 조사`}
                  onClick={() => onOpen(store.id)}
                  className={BTN_PRIMARY}
                >
                  조사
                </button>
              )}
            </div>
            {open && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!saving) onSave(store.id);
                }}
                className="mt-3 flex flex-col gap-3"
              >
                <fieldset disabled={saving} className="flex min-w-0 flex-col gap-4 border-0 p-0">
                  {menus.map((menu) => {
                    const entry = draft[menu.id];
                    const listing = store.listings.find((l) => l.menuId === menu.id);
                    return (
                      <div key={menu.id} role="group" aria-label={`${menu.name} 판정`}>
                        <strong className="text-label font-bold text-ink">{menu.name}</strong>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          {RESULTS.map((r) => (
                            <button
                              key={r}
                              type="button"
                              aria-pressed={entry?.result === r}
                              onClick={() => onChange(menu.id, toggleResult(draft, menu.id, r, listing)[menu.id] ?? null)}
                              className={`min-h-12 rounded-control border px-2 text-label font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                                entry?.result === r
                                  ? `${RESULT_TONE[r]} ring-2 ring-current/25`
                                  : 'border-line-strong bg-surface text-ink-2'
                              }`}
                            >
                              {RESULT_LABELS[r]}
                            </button>
                          ))}
                        </div>
                        <EntryFields
                          menu={menu}
                          listing={listing}
                          entry={entry}
                          onChange={(next) => onChange(menu.id, next)}
                        />
                      </div>
                    );
                  })}
                </fieldset>
                <p className={HINT}>{entryProgress(menus.length, draft)}</p>
                {/* 저장 버튼 옆에서도 보이게 한다. 읽어 주기는 화면 위의 알림이 맡는다. */}
                {error && <p className={ALERT}>{error}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                    저장
                  </button>
                  <button type="button" onClick={onCancel} disabled={saving} className={BTN_SECONDARY}>
                    취소
                  </button>
                </div>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}
