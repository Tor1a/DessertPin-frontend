"use client";

import { useRef, useState } from "react";
import { MAX_FAV_AREAS } from "@/lib/favorites";
import type { AreaRef } from "@/lib/types";
import { useFavorites } from "./useFavorites";
import { useMyArea } from "./useMyArea";

const TEXT_BUTTON =
  "inline-flex h-11 items-center rounded-chip px-3 text-label font-semibold whitespace-nowrap text-ink underline underline-offset-4 transition-colors hover:bg-sunken";
const CHIP =
  "inline-flex h-11 items-center rounded-chip border px-4 text-label font-semibold whitespace-nowrap transition-colors";

// 홈의 관심 상권 편집. 첫 상권이 기본(내 동네)이다.
export default function MyAreaBar({ areas }: { areas: AreaRef[] }) {
  // 공개 목록에서 빠진 상권을 저장 목록에서 지운다
  useMyArea(areas, { pruneInvalid: true });
  const { areas: saved, addArea, removeArea, makeDefault } = useFavorites();
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  if (areas.length === 0) return null;

  // 누른 버튼이 사라져도 키보드 위치를 잃지 않게 펼침 버튼으로 돌려놓는다
  const refocus = () => {
    setFull(false);
    toggleRef.current?.focus();
  };
  const showFull = open && full && saved.length >= MAX_FAV_AREAS;

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        {saved.length > 0 && (
          <ul aria-label="관심 상권" className="flex max-w-full flex-wrap gap-2">
            {saved.map((area, index) => (
              <li
                key={area.slug}
                className="inline-flex max-w-full flex-wrap items-center rounded-chip border border-line-strong bg-surface pr-1 pl-4"
              >
                <span className="mr-1 text-label font-bold text-ink [overflow-wrap:anywhere]">{area.name}</span>
                {index === 0 ? (
                  <span className="mr-1 rounded-chip bg-coral-soft px-2 py-0.5 text-caption font-semibold whitespace-nowrap text-coral-ink">
                    기본
                  </span>
                ) : (
                  <button
                    type="button"
                    aria-label={`${area.name} 기본으로`}
                    onClick={() => {
                      makeDefault(area.slug);
                      refocus();
                    }}
                    className={TEXT_BUTTON}
                  >
                    기본으로
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`${area.name} 빼기`}
                  onClick={() => {
                    removeArea(area.slug);
                    refocus();
                  }}
                  className={TEXT_BUTTON}
                >
                  빼기
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls="my-area-list"
          onClick={() => {
            setOpen((v) => !v);
            setFull(false);
          }}
          className={`${CHIP} border-line-strong bg-surface text-ink hover:border-ink hover:bg-sunken`}
        >
          상권 추가
        </button>
      </div>
      <ul id="my-area-list" hidden={!open} className={open ? "mt-2 flex flex-wrap gap-2" : undefined}>
        {areas.map((area) => {
          const on = saved.some((s) => s.slug === area.slug);
          return (
            <li key={area.slug}>
              <button
                type="button"
                aria-pressed={on}
                disabled={on}
                onClick={() => {
                  if (addArea(area)) {
                    setOpen(false);
                    refocus();
                  } else {
                    setFull(true);
                  }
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
      <p role="status" className={showFull ? "mt-2 text-caption text-ink-3" : undefined}>
        {showFull ? `관심 상권은 ${MAX_FAV_AREAS}곳까지 저장할 수 있어요` : null}
      </p>
    </div>
  );
}
