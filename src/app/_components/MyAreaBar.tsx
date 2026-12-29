"use client";

import { useRef, useState } from "react";
import { MAX_FAV_AREAS } from "@/lib/favorites";
import type { AreaRef } from "@/lib/types";
import { useMyArea } from "./useMyArea";

const TEXT_BUTTON =
  "inline-flex h-11 items-center rounded-control px-3 text-label font-semibold text-ink underline underline-offset-4 transition-colors hover:bg-sunken";
const CHIP =
  "inline-flex h-11 items-center rounded-chip border px-4 text-label font-semibold whitespace-nowrap transition-colors";

export default function MyAreaBar({ areas }: { areas: AreaRef[] }) {
  const { myArea, choose, clear } = useMyArea(areas, { pruneInvalid: true });
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  if (areas.length === 0) return null;

  // 누른 버튼이 사라져도 키보드 위치를 잃지 않게 펼침 버튼으로 돌려놓는다
  const close = () => {
    setOpen(false);
    setFull(false);
    toggleRef.current?.focus();
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
        {myArea && <p className="mr-2 text-label font-bold text-ink">내 동네: {myArea.name}</p>}
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls="my-area-list"
          onClick={() => {
            setOpen((v) => !v);
            setFull(false);
          }}
          className={myArea ? TEXT_BUTTON : `${CHIP} border-line-strong bg-surface text-ink hover:border-ink hover:bg-sunken`}
        >
          {myArea ? "변경" : "내 동네 고르기"}
        </button>
        {myArea && (
          <button
            type="button"
            onClick={() => {
              clear();
              close();
            }}
            className={TEXT_BUTTON}
          >
            초기화
          </button>
        )}
      </div>
      <ul id="my-area-list" hidden={!open} className={open ? "mt-2 flex flex-wrap gap-2" : undefined}>
        {areas.map((area) => {
          const on = area.slug === myArea?.slug;
          return (
            <li key={area.slug}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => {
                  if (choose(area)) close();
                  else setFull(true);
                }}
                className={`${CHIP} ${on ? "border-ink bg-ink text-white" : "border-line-strong bg-surface text-ink hover:border-ink hover:bg-sunken"}`}
              >
                {area.name}
              </button>
            </li>
          );
        })}
      </ul>
      {/* 안내를 읽어 주도록 영역은 남겨 두고 내용만 바꾼다 */}
      <p role="status" className={open && full ? "mt-2 text-caption text-ink-3" : undefined}>
        {open && full ? `관심 상권은 ${MAX_FAV_AREAS}곳까지 저장할 수 있어요` : null}
      </p>
    </div>
  );
}
