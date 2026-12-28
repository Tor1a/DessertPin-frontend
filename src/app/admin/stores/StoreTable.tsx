import { Fragment } from "react";
import type {
  AdminStore,
  Area,
  CheckTier,
  StoreStatus,
  StoreType,
} from "@/lib/types";
import { safeOrderUrl } from "@/lib/purchaseGuide";
import { isStoreDeletable } from "@/lib/storeForm";
import StoreEditForm, { type StoreEditValues } from "./StoreEditForm";
import {
  BTN_DANGER_SM,
  BTN_SECONDARY_SM,
  CHECKBOX,
  DETAIL_BOX,
  DETAIL_CELL,
  LINK,
  SELECT_SM,
  TABLE,
  TABLE_WRAP_TALL,
} from "../_ui/styles";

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
    <div className={TABLE_WRAP_TALL}>
      <table className={TABLE}>
        <thead>
          <tr>
            <th>이름</th>
            <th>주소</th>
            <th>상권</th>
            <th>인스타그램</th>
            <th>유형</th>
            <th>조사 주기</th>
            <th>영업 상태</th>
            <th className="text-center">공개</th>
            <th>수정</th>
            <th>삭제</th>
          </tr>
        </thead>
        <tbody>
          {stores.map((s) => {
            const editing = editingId === s.id;
            const busy = pendingIds.has(s.id) || (editing && editSaving);
            const orderUrl = safeOrderUrl(s.orderUrl);
            return (
              <Fragment key={s.id}>
                <tr aria-busy={busy || undefined} className={editing ? "bg-cream/70" : undefined}>
                  <td className="min-w-36 font-semibold text-ink [overflow-wrap:anywhere]">{s.name}</td>
                  <td className="min-w-44 text-label text-ink-2 [overflow-wrap:anywhere]">{s.address}</td>
                  <td className="min-w-24 text-label text-ink-2">{s.areaIds.map(areaName).join(", ")}</td>
                  <td className="text-label">
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {s.instagramHandle && (
                        <a
                          href={`https://www.instagram.com/${s.instagramHandle}/`}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className={LINK}
                        >
                          @{s.instagramHandle}
                        </a>
                      )}
                      {orderUrl && (
                        <a
                          href={orderUrl}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className={`${LINK} whitespace-nowrap`}
                        >
                          예약·주문 링크
                        </a>
                      )}
                    </div>
                  </td>
                  <td>
                    <select
                      aria-label={`${s.name} 유형`}
                      value={s.storeType}
                      disabled={busy}
                      onChange={(e) =>
                        onPatch(s.id, { storeType: e.target.value as StoreType })
                      }
                      className={SELECT_SM}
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
                      className={SELECT_SM}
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
                      className={SELECT_SM}
                    >
                      {STORE_STATUSES.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="text-center">
                    <input
                      type="checkbox"
                      aria-label={`${s.name} 공개`}
                      checked={s.published}
                      disabled={busy}
                      onChange={(e) =>
                        onPatch(s.id, { published: e.target.checked })
                      }
                      className={`${CHECKBOX} inline-block align-middle`}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      aria-label={`${s.name} 수정`}
                      disabled={editingId !== null}
                      onClick={() => onEdit(s.id)}
                      className={BTN_SECONDARY_SM}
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
                        className={BTN_DANGER_SM}
                      >
                        삭제
                      </button>
                    )}
                  </td>
                </tr>
                {editing && (
                  <tr data-detail="">
                    <td colSpan={10} className={DETAIL_CELL}>
                      <div className={DETAIL_BOX}>
                        <StoreEditForm
                          store={s}
                          areas={areas}
                          saving={editSaving}
                          onSave={(values) => onSaveEdit(s, values)}
                          onCancel={onCancelEdit}
                        />
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
