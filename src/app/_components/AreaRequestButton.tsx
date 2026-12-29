"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { areaRequestStore, rememberRequest, requestedRecently, sendAreaRequest } from "@/lib/areaRequest";
import { currentVisitorId } from "@/lib/usage";
import { PRIMARY_BUTTON } from "./reportStyles";

type Props = { areaSlug: string; menuSlug: string };

// 서버 렌더와 하이드레이션에서는 버튼을 그리고, 저장한 요청은 그 뒤에 반영한다.
const serverSnapshot = () => false;

// 판매처 없는 상권 × 메뉴의 조사 요청
export default function AreaRequestButton({ areaSlug, menuSlug }: Props) {
  const key = `${areaSlug}/${menuSlug}`;
  const done = useSyncExternalStore(
    areaRequestStore.subscribe,
    () => requestedRecently(areaRequestStore.read(), key, new Date()),
    serverSnapshot,
  );
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const statusRef = useRef<HTMLParagraphElement>(null);

  async function request() {
    setSending(true);
    setFailed(false);
    let sent = false;
    try {
      sent = await sendAreaRequest({ visitorId: currentVisitorId(), areaSlug, menuSlug });
    } catch {
      // 방문자 번호를 만들 수 없는 브라우저. 다시 시도 안내를 보여준다.
    }
    setSending(false);
    setFailed(!sent);
    if (sent) {
      areaRequestStore.write(rememberRequest(areaRequestStore.read(), key, new Date()));
      // 버튼이 사라지므로 키보드 초점을 완료 문구로 옮긴다.
      statusRef.current?.focus();
    }
  }

  return (
    <div className="mt-4 flex flex-col items-center gap-2 text-center">
      {!done && (
        <>
          <button type="button" disabled={sending} onClick={request} className={PRIMARY_BUTTON}>
            이 동네에서 찾아주세요
          </button>
          <p className="text-caption text-ink-3">알림은 보내지 않아요. 조사할 때 참고해요.</p>
        </>
      )}
      <p ref={statusRef} tabIndex={-1} role="status" className="text-label font-semibold text-ink">
        {done ? "요청을 받았어요. 조사할 때 참고할게요." : failed ? "잠시 후 다시 시도해 주세요." : ""}
      </p>
    </div>
  );
}
