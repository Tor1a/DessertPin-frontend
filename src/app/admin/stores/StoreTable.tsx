import { Fragment } from "react";
import type {
  AdminStore,
  Area,
  CheckTier,
  StoreStatus,
  StoreType,
} from "@/lib/types";
import { isStoreDeletable } from "@/lib/storeForm";
import StoreEditForm, { type StoreEditValues } from "./StoreEditForm";

const STORE_TYPES: StoreType[] = [
  "UNKNOWN",
  "INDEPENDENT",
  "CHAIN",
  "CONVENIENCE",
];
const CHECK_TIERS: CheckTier[] = ["FREQUENT", "WEEKLY", "MONTHLY"];
const STORE_STATUSES: StoreStatus[] = ["ACTIVE", "TEMP_CLOSED", "CLOSED"];

export type StorePatch = Partial<
  Pick<AdminStore, "storeType" | "checkTier" | "status" | "published">
>;

type Props = {
  stores: AdminStore[];
  areas: Area[];
  pendingIds: ReadonlySet<string>;
  onPatch: (id: string, patch: StorePatch) => void;
  editingId: string | null;
  editSaving: boolean;
  onEdit: (id: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: (store: AdminStore, values: StoreEditValues) => void;
  onDelete: (store: AdminStore) => void;
};

export default function StoreTable({
  stores,
  areas,
  pendingIds,
  onPatch,
  editingId,
  editSaving,
  onEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
}: Props) {
  const areaName = (id: number) =>
    areas.find((a) => a.id === id)?.name ?? String(id);
  return (
    <table>
      <thead>
        <tr>
          <th>이름</th>
          <th>주소</th>
          <th>상권</th>
          <th>인스타그램</th>
          <th>유형</th>
          <th>조사 주기</th>
          <th>영업 상태</th>
          <th>공개</th>
          <th>수정</th>
          <th>삭제</th>
        </tr>
      </thead>
      <tbody>
        {stores.map((s) => {
          const editing = editingId === s.id;
          const busy = pendingIds.has(s.id) || (editing && editSaving);
          return (
            <Fragment key={s.id}>
              <tr>
                <td>{s.name}</td>
                <td>{s.address}</td>
                <td>{s.areaIds.map(areaName).join(", ")}</td>
                <td>
                  {s.instagramHandle && (
                    <a
                      href={`https://www.instagram.com/${s.instagramHandle}/`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      @{s.instagramHandle}
                    </a>
                  )}
                </td>
                <td>
                  <select
                    aria-label={`${s.name} 유형`}
                    value={s.storeType}
                    disabled={busy}
                    onChange={(e) =>
                      onPatch(s.id, { storeType: e.target.value as StoreType })
                    }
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
                    onChange={(e) =>
                      onPatch(s.id, { checkTier: e.target.value as CheckTier })
                    }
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
                    onChange={(e) =>
                      onPatch(s.id, { status: e.target.value as StoreStatus })
                    }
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
                    onChange={(e) =>
                      onPatch(s.id, { published: e.target.checked })
                    }
                  />
                </td>
                <td>
                  <button
                    type="button"
                    aria-label={`${s.name} 수정`}
                    disabled={editingId !== null}
                    onClick={() => onEdit(s.id)}
                  >
                    수정
                  </button>
                </td>
                <td>
                  {isStoreDeletable(s) && (
                    <button
                      type="button"
                      aria-label={`${s.name} 삭제`}
                      disabled={busy}
                      onClick={() => onDelete(s)}
                    >
                      삭제
                    </button>
                  )}
                </td>
              </tr>
              {editing && (
                <tr>
                  <td colSpan={10}>
                    <StoreEditForm
                      store={s}
                      areas={areas}
                      saving={editSaving}
                      onSave={(values) => onSaveEdit(s, values)}
                      onCancel={onCancelEdit}
                    />
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
