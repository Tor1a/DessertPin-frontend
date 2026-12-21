import type { AdminStore, CheckTier, StoreStatus, StoreType } from '@/lib/types';

const STORE_TYPES: StoreType[] = ['UNKNOWN', 'INDEPENDENT', 'CHAIN', 'CONVENIENCE'];
const CHECK_TIERS: CheckTier[] = ['FREQUENT', 'WEEKLY', 'MONTHLY'];
const STORE_STATUSES: StoreStatus[] = ['ACTIVE', 'TEMP_CLOSED', 'CLOSED'];

export type StorePatch = Partial<Pick<AdminStore, 'storeType' | 'checkTier' | 'status' | 'published'>>;

type Props = {
  stores: AdminStore[];
  pendingIds: ReadonlySet<string>;
  onPatch: (id: string, patch: StorePatch) => void;
};

export default function StoreTable({ stores, pendingIds, onPatch }: Props) {
  return (
    <table>
      <thead>
        <tr>
          <th>이름</th>
          <th>주소</th>
          <th>인스타그램</th>
          <th>유형</th>
          <th>조사 주기</th>
          <th>영업 상태</th>
          <th>공개</th>
        </tr>
      </thead>
      <tbody>
        {stores.map((s) => {
          const busy = pendingIds.has(s.id);
          return (
            <tr key={s.id}>
              <td>{s.name}</td>
              <td>{s.address}</td>
              <td>
                {s.instagramHandle && (
                  <a href={`https://www.instagram.com/${s.instagramHandle}/`} target="_blank" rel="noreferrer">
                    @{s.instagramHandle}
                  </a>
                )}
              </td>
              <td>
                <select
                  aria-label={`${s.name} 유형`}
                  value={s.storeType}
                  disabled={busy}
                  onChange={(e) => onPatch(s.id, { storeType: e.target.value as StoreType })}
                >
                  {STORE_TYPES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <select
                  aria-label={`${s.name} 조사 주기`}
                  value={s.checkTier}
                  disabled={busy}
                  onChange={(e) => onPatch(s.id, { checkTier: e.target.value as CheckTier })}
                >
                  {CHECK_TIERS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <select
                  aria-label={`${s.name} 영업 상태`}
                  value={s.status}
                  disabled={busy}
                  onChange={(e) => onPatch(s.id, { status: e.target.value as StoreStatus })}
                >
                  {STORE_STATUSES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <input
                  type="checkbox"
                  aria-label={`${s.name} 공개`}
                  checked={s.published}
                  disabled={busy}
                  onChange={(e) => onPatch(s.id, { published: e.target.checked })}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
