import {
  foundEntry,
  needsEvidence,
  PURCHASE_MODE_LABELS,
  RESULT_LABELS,
  SOURCE_LABELS,
  type Draft,
  type DraftEntry,
} from '@/lib/surveyDraft';
import type { CheckResult, PurchaseMode, SourceType, SurveyData, SurveyStore } from '@/lib/types';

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
    >
      <h3>{store.name} 조사</h3>
      <fieldset disabled={saving}>
        {menus.map((menu) => {
          const entry = draft[menu.id];
          const listing = store.listings.find((l) => l.menuId === menu.id);
          const evidence = entry ? needsEvidence(listing, entry.result) : false;
          return (
            <div key={menu.id} role="group" aria-label={`${menu.name} 판정`}>
              <strong>{menu.name}</strong>{' '}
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
                >
                  {RESULT_LABELS[r]}
                </button>
              ))}
              {entry && evidence && (
                <>
                  {' '}
                  <label>
                    {menu.name} 근거 종류{' '}
                    <select
                      value={entry.sourceType ?? ''}
                      onChange={(e) =>
                        onChange(menu.id, { ...entry, sourceType: (e.target.value || undefined) as SourceType | undefined })
                      }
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
                      <label>
                        {menu.name} 게시물 링크{' '}
                        <input
                          type="url"
                          value={entry.sourceUrl ?? ''}
                          onChange={(e) => onChange(menu.id, { ...entry, sourceUrl: e.target.value })}
                        />
                      </label>{' '}
                      <label>
                        {menu.name} 게시일{' '}
                        <input
                          type="date"
                          value={entry.sourcePublishedOn ?? ''}
                          onChange={(e) => onChange(menu.id, { ...entry, sourcePublishedOn: e.target.value })}
                        />
                      </label>
                    </>
                  )}
                </>
              )}
              {entry?.result === 'FOUND' && (
                <>
                  {' '}
                  <label>
                    {menu.name} 구매 방식{' '}
                    <select
                      value={entry.purchaseMode ?? 'UNKNOWN'}
                      onChange={(e) => onChange(menu.id, { ...entry, purchaseMode: e.target.value as PurchaseMode })}
                    >
                      {PURCHASE_MODES.map((m) => (
                        <option key={m} value={m}>
                          {PURCHASE_MODE_LABELS[m]}
                        </option>
                      ))}
                    </select>
                  </label>{' '}
                  <label>
                    {menu.name} 판매 조건{' '}
                    <input
                      value={entry.saleNote ?? ''}
                      placeholder="금·토만"
                      onChange={(e) => onChange(menu.id, { ...entry, saleNote: e.target.value })}
                    />
                  </label>
                </>
              )}
            </div>
          );
        })}
      </fieldset>
      <button type="submit" disabled={saving}>
        저장
      </button>{' '}
      <button type="button" onClick={onCancel} disabled={saving}>
        취소
      </button>
    </form>
  );
}
