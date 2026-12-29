"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { PURCHASE_MODE_LABELS } from "@/lib/publicFormat";
import { buildReport, reportResultMessage, seenOnRange, sendReport } from "@/lib/report";
import type { AreaRef, PurchaseMode } from "@/lib/types";
import { currentVisitorId } from "@/lib/usage";
import { PRIMARY_BUTTON, REPORT_NOTICE, SECONDARY_BUTTON } from "./reportStyles";

// area: 상권이 정해진 화면, areas: 상권부터 고르는 화면
type Props = { menuSlug: string; listedStoreIds: string[] } & ({ area: AreaRef } | { areas: AreaRef[] });

type StoreOption = { id: string; name: string };

const UNLISTED = "unlisted";
const MODES = (Object.keys(PURCHASE_MODE_LABELS) as PurchaseMode[]).filter((mode) => PURCHASE_MODE_LABELS[mode]);
const CONTROL =
  "h-11 w-full min-w-0 rounded-control border border-line-strong bg-surface px-3 text-body font-normal text-ink";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-label font-semibold text-ink">
      {label}
      {children}
    </label>
  );
}

export default function ReportForm(props: Props) {
  const { menuSlug, listedStoreIds } = props;
  const fixedArea = "area" in props ? props.area : null;
  const [open, setOpen] = useState(false);
  const [areaSlug, setAreaSlug] = useState(fixedArea?.slug ?? "");
  const [stores, setStores] = useState<StoreOption[]>([]);
  // 고른 매장 번호, UNLISTED(목록에 없어요), 또는 아직 안 고른 ""
  const [choice, setChoice] = useState("");
  const [today, setToday] = useState({ min: "", max: "" });
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const toggleRef = useRef<HTMLButtonElement>(null);
  // 상권을 빨리 바꾸면 늦게 온 매장 목록은 버린다.
  const latestLoad = useRef(0);

  async function loadStores(slug: string) {
    const load = ++latestLoad.current;
    setStores([]);
    setChoice("");
    if (!slug) {
      return;
    }
    try {
      const res = await fetch(`/api/public/areas/${encodeURIComponent(slug)}/stores`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const list = (await res.json()) as StoreOption[];
      if (load === latestLoad.current) {
        setStores(list.filter((store) => !listedStoreIds.includes(store.id)));
      }
    } catch {
      // 목록이 없어도 "목록에 없어요"로는 제보할 수 있다.
      if (load === latestLoad.current) {
        setMessage(reportResultMessage("network"));
      }
    }
  }

  function close() {
    setOpen(false);
    toggleRef.current?.focus();
  }

  function toggle() {
    setMessage("");
    if (open) {
      close();
      return;
    }
    setOpen(true);
    setToday(seenOnRange(new Date().toISOString()));
    void loadStores(areaSlug);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    setSending(true);
    setMessage("");
    let status: number | "network" = "network";
    try {
      const report = buildReport({
        kind: "NEW_STORE",
        visitorId: currentVisitorId(),
        menuSlug,
        storeId: choice === UNLISTED ? null : choice,
        storeName: text("storeName"),
        areaSlug,
        storeLink: text("storeLink"),
        seenOn: text("seenOn"),
        evidenceUrl: text("evidenceUrl"),
        purchaseMode: text("purchaseMode") as PurchaseMode | "",
        note: text("note"),
        now: new Date().toISOString(),
      });
      status = report.ok ? await sendReport(report.body) : 400;
    } catch {
      // 방문자 번호를 만들 수 없는 브라우저. 다시 시도 안내를 보여준다.
    }
    setSending(false);
    setMessage(reportResultMessage(status));
    if (status === 204) {
      close();
    }
  }

  return (
    <section className="mt-8">
      <button ref={toggleRef} type="button" aria-expanded={open} onClick={toggle} className={SECONDARY_BUTTON}>
        판매처 제보하기
      </button>
      {open && (
        <form
          onSubmit={submit}
          aria-label="판매처 제보"
          className="mt-3 flex max-w-xl flex-col gap-4 rounded-card border border-line bg-surface p-4 shadow-card lg:p-5"
        >
          {"areas" in props && (
            <Field label="상권">
              <select
                required
                value={areaSlug}
                onChange={(e) => {
                  setAreaSlug(e.target.value);
                  setMessage("");
                  void loadStores(e.target.value);
                }}
                className={CONTROL}
              >
                <option value="">상권 선택</option>
                {props.areas.map((area) => (
                  <option key={area.slug} value={area.slug}>
                    {area.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="매장">
            <select required value={choice} onChange={(e) => setChoice(e.target.value)} className={CONTROL}>
              <option value="">매장 선택</option>
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
              <option value={UNLISTED}>목록에 없어요</option>
            </select>
          </Field>
          {choice === UNLISTED && (
            <>
              <Field label="매장 이름">
                <input name="storeName" required maxLength={50} className={CONTROL} />
              </Field>
              <Field label="SNS/링크 (선택)">
                <input name="storeLink" type="url" maxLength={300} placeholder="https://" className={CONTROL} />
              </Field>
            </>
          )}
          <Field label="목격일">
            <input name="seenOn" type="date" defaultValue={today.max} min={today.min} max={today.max} className={CONTROL} />
          </Field>
          <Field label="근거 링크 (선택)">
            <input name="evidenceUrl" type="url" maxLength={500} placeholder="https://" className={CONTROL} />
          </Field>
          <Field label="구매 방식 (선택)">
            <select name="purchaseMode" defaultValue="" className={CONTROL}>
              <option value="">선택 안 함</option>
              {MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {PURCHASE_MODE_LABELS[mode]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="메모 (선택)">
            <input name="note" maxLength={200} className={CONTROL} />
          </Field>
          <p className="flex flex-wrap gap-2">
            <button type="submit" disabled={sending} className={PRIMARY_BUTTON}>
              제보하기
            </button>
            <button type="button" onClick={close} className={SECONDARY_BUTTON}>
              취소
            </button>
          </p>
          <p className="text-caption text-ink-3">{REPORT_NOTICE}</p>
        </form>
      )}
      {/* 제출 버튼 가까이, 폼이 닫히면 펼침 버튼 바로 아래에 보인다 */}
      <p role="status" className="text-label font-semibold text-ink not-empty:mt-3">
        {message}
      </p>
    </section>
  );
}
