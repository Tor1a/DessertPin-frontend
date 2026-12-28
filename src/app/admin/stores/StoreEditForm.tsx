import { useState, type FormEvent } from "react";
import type { AdminStore, Area } from "@/lib/types";
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CHECK_LABEL,
  CHECKBOX,
  FIELD,
  FIELDSET,
  FORM_ACTIONS,
  FORM_GRID,
  INPUT,
  LEGEND,
  SUB_TITLE,
} from "../_ui/styles";

export type StoreEditValues = {
  name: string;
  address: string;
  lat: string;
  lng: string;
  instagram: string;
  orderUrl: string;
  areaIds: number[];
};

type Props = {
  store: AdminStore;
  areas: Area[];
  saving: boolean;
  onSave: (values: StoreEditValues) => void;
  onCancel: () => void;
};

export default function StoreEditForm({
  store,
  areas,
  saving,
  onSave,
  onCancel,
}: Props) {
  const [name, setName] = useState(store.name);
  const [address, setAddress] = useState(store.address);
  const [lat, setLat] = useState(String(store.lat));
  const [lng, setLng] = useState(String(store.lng));
  const [instagram, setInstagram] = useState(store.instagramHandle ?? "");
  const [orderUrl, setOrderUrl] = useState(store.orderUrl ?? "");
  const [areaIds, setAreaIds] = useState<number[]>(store.areaIds);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!saving) onSave({ name, address, lat, lng, instagram, orderUrl, areaIds });
  }

  function toggleArea(id: number, checked: boolean) {
    setAreaIds((prev) =>
      checked
        ? [...prev.filter((x) => x !== id), id]
        : prev.filter((x) => x !== id),
    );
  }

  return (
    <form onSubmit={submit} noValidate className="py-1">
      <h3 className={SUB_TITLE}>{store.name} 수정</h3>
      <fieldset disabled={saving} className="mt-3 min-w-0 border-0 p-0">
        <div className={FORM_GRID}>
          <label className={FIELD}>
            이름{" "}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className={INPUT}
            />
          </label>
          <label className={`${FIELD} lg:col-span-3`}>
            주소{" "}
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              className={INPUT}
            />
          </label>
          <label className={FIELD}>
            위도{" "}
            <input
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              required
              className={`${INPUT} tabular-nums`}
            />
          </label>
          <label className={FIELD}>
            경도{" "}
            <input
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              required
              className={`${INPUT} tabular-nums`}
            />
          </label>
          <label className={`${FIELD} sm:col-span-2`}>
            인스타그램{" "}
            <input
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              className={INPUT}
            />
          </label>
          <label className={`${FIELD} sm:col-span-2`}>
            예약·주문 링크{" "}
            <input
              type="url"
              inputMode="url"
              placeholder="https://"
              value={orderUrl}
              onChange={(e) => setOrderUrl(e.target.value)}
              className={INPUT}
            />
          </label>
        </div>
        <fieldset className="mt-4 min-w-0 border-0 p-0">
          <legend className={LEGEND}>상권</legend>
          <div className={FIELDSET}>
            {areas.map((a) => (
              <label key={a.id} className={CHECK_LABEL}>
                <input
                  type="checkbox"
                  checked={areaIds.includes(a.id)}
                  onChange={(e) => toggleArea(a.id, e.target.checked)}
                  className={CHECKBOX}
                />{" "}
                {a.name}{" "}
              </label>
            ))}
          </div>
        </fieldset>
      </fieldset>
      <div className={`${FORM_ACTIONS} mt-4`}>
        <button type="submit" disabled={saving} className={BTN_PRIMARY}>
          저장
        </button>{" "}
        <button type="button" onClick={onCancel} disabled={saving} className={BTN_SECONDARY}>
          취소
        </button>
      </div>
    </form>
  );
}
