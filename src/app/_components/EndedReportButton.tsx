"use client";

import { useRef, useState } from "react";
import { buildReport, reportResultMessage, sendEndedReport } from "@/lib/report";
import { currentVisitorId } from "@/lib/usage";
import { PRIMARY_BUTTON, REPORT_NOTICE, SECONDARY_BUTTON } from "./reportStyles";

// 매장 카드의 판매 종료 제보. 확인 문구를 한 번 보여준 뒤 보낸다.
export default function EndedReportButton({ menuSlug, storeId }: { menuSlug: string; storeId: string }) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const toggleRef = useRef<HTMLButtonElement>(null);

  // 누른 버튼이 사라져도 키보드 위치를 잃지 않게 펼침 버튼으로 돌려놓는다
  function close() {
    setOpen(false);
    toggleRef.current?.focus();
  }

  async function submit() {
    setSending(true);
    setMessage("");
    let status: number | "network" = "network";
    try {
      const report = buildReport({
        kind: "ENDED",
        visitorId: currentVisitorId(),
        menuSlug,
        storeId,
        now: new Date().toISOString(),
      });
      status = report.ok ? await sendEndedReport(report.body) : 400;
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
        onClick={() => {
          setOpen((v) => !v);
          setMessage("");
        }}
        className="inline-flex h-11 items-center rounded-control text-caption font-semibold text-ink-3 underline underline-offset-4 hover:text-ink"
      >
        판매가 끝났나요?
      </button>
      {open && (
        <div className="rounded-control bg-sunken p-3">
          <p className="text-label font-semibold text-ink">판매가 끝난 것 같다고 알려 주시면 다시 확인할게요.</p>
          <p className="mt-2 flex flex-wrap gap-2">
            <button type="button" disabled={sending} onClick={submit} className={PRIMARY_BUTTON}>
              제보하기
            </button>
            <button type="button" onClick={close} className={SECONDARY_BUTTON}>
              취소
            </button>
          </p>
          <p className="mt-2 text-caption text-ink-3">{REPORT_NOTICE}</p>
        </div>
      )}
      <p role="status" className="text-caption font-semibold text-ink not-empty:mt-2">
        {message}
      </p>
    </div>
  );
}
