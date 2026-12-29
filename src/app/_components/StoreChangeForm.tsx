"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  buildChoiceReport,
  CHANGE_CHOICES,
  reportResultMessage,
  sendEndedReport,
  sendReport,
  type ChangeChoice,
} from "@/lib/report";
import { currentVisitorId } from "@/lib/usage";
import { CONTROL, FIELD_LABEL, PRIMARY_BUTTON, REPORT_NOTICE, SECONDARY_BUTTON } from "./reportStyles";

// 매장 카드의 정보 수정 제보. 무엇이 달라졌는지 하나를 골라 보낸다.
export default function StoreChangeForm({ menuSlug, storeId }: { menuSlug: string; storeId: string }) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<ChangeChoice | "">("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const toggleRef = useRef<HTMLButtonElement>(null);

  // 누른 버튼이 사라져도 키보드 위치를 잃지 않게 펼침 버튼으로 돌려놓는다
  function close() {
    setOpen(false);
    setChoice("");
    toggleRef.current?.focus();
  }

  function toggle() {
    setMessage("");
    if (open) {
      close();
      return;
    }
    setOpen(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!choice) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    setSending(true);
    setMessage("");
    let status: number | "network" = "network";
    try {
      const report = buildChoiceReport(choice, {
        visitorId: currentVisitorId(),
        menuSlug,
        storeId,
        note: text("note"),
        evidenceUrl: text("evidenceUrl"),
        now: new Date().toISOString(),
      });
      // 판매 종료에는 고칠 입력이 없고, 나머지는 400이면 입력을 확인하게 한다.
      const send = choice === "ENDED" ? sendEndedReport : sendReport;
      status = report.ok ? await send(report.body) : 400;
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
    <div className="mt-3 border-t border-line pt-1">
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className="inline-flex h-11 items-center rounded-control text-caption font-semibold text-ink-3 underline underline-offset-4 hover:text-ink"
      >
        정보가 달라졌나요?
      </button>
      {open && (
        <form onSubmit={submit} aria-label="정보 수정 제보" className="flex flex-col gap-3 rounded-control bg-sunken p-3">
          <fieldset role="radiogroup" aria-required="true" className="min-w-0 border-0 p-0">
            <legend className="sr-only">정보가 달라졌나요?</legend>
            {CHANGE_CHOICES.map(([value, label]) => (
              <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 text-label font-semibold text-ink">
                <input
                  type="radio"
                  name="choice"
                  value={value}
                  required
                  checked={choice === value}
                  onChange={() => {
                    setChoice(value);
                    setMessage("");
                  }}
                  className="size-[18px] shrink-0 accent-ink"
                />
                {label}
              </label>
            ))}
          </fieldset>
          {/* 판매 종료 제보는 메모·링크를 보내지 않으므로 입력도 받지 않는다 */}
          {choice !== "ENDED" && (
            <>
              <label className={FIELD_LABEL}>
                메모 (선택)
                <input name="note" maxLength={200} className={CONTROL} />
              </label>
              <label className={FIELD_LABEL}>
                근거 링크 (선택)
                <input name="evidenceUrl" type="url" maxLength={500} placeholder="https://" className={CONTROL} />
              </label>
            </>
          )}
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
      <p role="status" className="text-caption font-semibold text-ink not-empty:mt-2">
        {message}
      </p>
    </div>
  );
}
