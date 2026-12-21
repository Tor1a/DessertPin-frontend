import { useState, type FormEvent } from "react";
import type { AdminStore, Area } from "@/lib/types";

export type StoreEditValues = {
  name: string;
  address: string;
  lat: string;
  lng: string;
  instagram: string;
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
  const [areaIds, setAreaIds] = useState<number[]>(store.areaIds);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!saving) onSave({ name, address, lat, lng, instagram, areaIds });
  }

  function toggleArea(id: number, checked: boolean) {
    setAreaIds((prev) =>
      checked
        ? [...prev.filter((x) => x !== id), id]
        : prev.filter((x) => x !== id),
    );
  }

  return (
    <form onSubmit={submit}>
      <h3>{store.name} 수정</h3>
      <fieldset disabled={saving}>
        <label>
          이름{" "}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>{" "}
        <label>
          주소{" "}
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />
        </label>{" "}
        <label>
          위도{" "}
          <input
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            required
          />
        </label>{" "}
        <label>
          경도{" "}
          <input
            value={lng}
            onChange={(e) => setLng(e.target.value)}
            required
          />
        </label>{" "}
        <label>
          인스타그램{" "}
          <input
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
          />
        </label>
        <fieldset>
          <legend>상권</legend>
          {areas.map((a) => (
            <label key={a.id}>
              <input
                type="checkbox"
                checked={areaIds.includes(a.id)}
                onChange={(e) => toggleArea(a.id, e.target.checked)}
              />{" "}
              {a.name}{" "}
            </label>
          ))}
        </fieldset>
      </fieldset>
      <button type="submit" disabled={saving}>
        저장
      </button>{" "}
      <button type="button" onClick={onCancel} disabled={saving}>
        취소
      </button>
    </form>
  );
}
