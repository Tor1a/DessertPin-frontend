"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { groupAreasByRegion, initialRegion } from "@/lib/areaRegions";
import { MAX_FAV_AREAS } from "@/lib/favorites";
import { toggleMenuAndRecord } from "@/lib/favoriteToggle";
import type { PublicArea } from "@/lib/types";
import { useFavorites } from "./useFavorites";
import { useMounted } from "./useMounted";
import { useMyArea } from "./useMyArea";

const TEXT_BUTTON =
  "inline-flex h-11 items-center rounded-chip px-3 text-label font-semibold whitespace-nowrap text-ink underline underline-offset-4 transition-colors hover:bg-sunken";
const CHIP =
  "inline-flex h-11 items-center rounded-chip border px-4 text-label font-semibold whitespace-nowrap transition-colors";

// 홈의 관심 상권 편집. 첫 상권이 기본(내 동네)이다.
export default function MyAreaBar({ areas }: { areas: PublicArea[] }) {
  // 공개 목록에서 빠진 상권을 저장 목록에서 지운다
  useMyArea(areas, { pruneInvalid: true });
  const {
    menus,
    areas: saved,
    addArea,
    removeArea,
    makeDefault,
  } = useFavorites();
  const mounted = useMounted();
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  // 상권 추가 목록은 지역(서울, 경기 등)별로 나눠 한 지역씩 보여 준다
  const groups = useMemo(() => groupAreasByRegion(areas), [areas]);
  const [region, setRegion] = useState<string | null>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const focusEdit = useRef(false);
  // 첫 상권을 저장하면 "상권 추가"가 사라지고 "편집"이 새로 생기므로 그려진 뒤에 옮긴다
  useEffect(() => {
    if (focusEdit.current && editRef.current) {
      focusEdit.current = false;
      editRef.current.focus();
    }
  });
  if (areas.length === 0) return null;
  // 저장값을 알기 전에는 어느 버튼을 보일지 몰라 자리만 잡아 둔다
  if (!mounted) return <div className="mt-3 min-h-11" />;

  // 상권 추가는 편집 중이거나 저장한 상권이 없을 때만 보인다
  const canAdd = editing || saved.length === 0;
  const picking = canAdd && open;
  // 저장한 상권을 모두 빼면 "완료" 버튼이 없어지므로 편집 화면도 닫는다
  const showMenus = editing && saved.length > 0;

  // 누른 버튼이 사라져도 키보드 위치를 잃지 않게 펼침 버튼으로 돌려놓는다
  const refocus = () => {
    setFull(false);
    toggleRef.current?.focus();
  };
  const showFull = picking && full && saved.length >= MAX_FAV_AREAS;
  // 고른 지역이 없으면 기본 관심 상권의 지역부터 연다
  const shownRegion =
    groups.find((g) => g.region === region)?.region ??
    initialRegion(
      groups,
      saved.map((s) => s.slug),
    );
  const shownAreas =
    groups.find((g) => g.region === shownRegion)?.areas ?? areas;

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        {saved.length > 0 && (
          <ul
            id="my-area-saved"
            aria-label="관심 상권"
            className="flex max-w-full flex-wrap gap-2"
          >
            {saved.map((area, index) => (
              <li
                key={area.slug}
                className={`inline-flex min-h-11 max-w-full flex-wrap items-center rounded-chip border border-line-strong bg-surface pl-4 ${editing ? "pr-1" : "pr-3"}`}
              >
                <span className="mr-1 text-label font-bold text-ink [overflow-wrap:anywhere]">
                  {area.name}
                </span>
                {index === 0 ? (
                  <span className="mr-1 rounded-chip bg-coral-soft px-2 py-0.5 text-caption font-semibold whitespace-nowrap text-coral-ink">
                    기본
                  </span>
                ) : editing ? (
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
                ) : null}
                {editing && (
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
                )}
              </li>
            ))}
          </ul>
        )}
        {canAdd && (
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
        )}
        {saved.length > 0 && (
          <button
            ref={editRef}
            type="button"
            aria-expanded={editing}
            aria-controls="my-area-saved"
            onClick={() => {
              setEditing((v) => !v);
              setOpen(false);
              setFull(false);
            }}
            className={TEXT_BUTTON}
          >
            {editing ? "완료" : "편집"}
          </button>
        )}
      </div>
      <div
        id="my-area-list"
        hidden={!picking}
        className={picking ? "mt-2" : undefined}
      >
        {groups.length > 1 && (
          <div
            role="group"
            aria-label="지역"
            className="mb-2 flex flex-wrap gap-1.5"
          >
            {groups.map((g) => {
              const on = g.region === shownRegion;
              return (
                <button
                  key={g.region}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setRegion(g.region)}
                  className={`inline-flex h-11 items-center gap-1 rounded-chip px-4 text-label font-bold whitespace-nowrap transition-colors ${on ? "bg-coral-soft text-coral-ink" : "text-ink-2 hover:bg-sunken"}`}
                >
                  {g.region}
                  <span className="font-medium tabular-nums opacity-70">
                    {g.areas.length}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <ul
          aria-label={shownRegion ? `${shownRegion} 상권` : "상권"}
          className="flex flex-wrap gap-2"
        >
          {shownAreas.map((area) => {
            const on = saved.some((s) => s.slug === area.slug);
            return (
              <li key={area.slug}>
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={on}
                  onClick={() => {
                    // 저장값에는 지역을 넣지 않는다
                    if (addArea({ slug: area.slug, name: area.name })) {
                      setOpen(false);
                      if (saved.length === 0) {
                        setEditing(false);
                        focusEdit.current = true;
                      } else {
                        refocus();
                      }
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
      </div>
      {/* 안내를 읽어 주도록 영역은 남겨 두고 내용만 바꾼다 */}
      <p
        role="status"
        className={showFull ? "mt-2 text-caption text-ink-3" : undefined}
      >
        {showFull
          ? `관심 상권은 ${MAX_FAV_AREAS}곳까지 저장할 수 있어요`
          : null}
      </p>
      {showMenus && (
        <div role="group" aria-labelledby="my-menus-label" className="mt-3">
          <p id="my-menus-label" className="text-label font-bold text-ink">
            관심 메뉴
          </p>
          {menus.length === 0 ? (
            <p className="mt-1 text-caption text-ink-3">
              메뉴 페이지에서 ☆를 눌러 관심 메뉴를 저장해 보세요
            </p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-2">
              {menus.map((menu) => (
                <li
                  key={menu.slug}
                  className="inline-flex min-h-11 max-w-full flex-wrap items-center rounded-chip border border-line-strong bg-surface pr-1 pl-1"
                >
                  <Link
                    href={`/menus/${menu.slug}`}
                    className="inline-flex min-h-11 min-w-0 items-center rounded-chip px-3 text-label font-semibold text-ink transition-colors [overflow-wrap:anywhere] hover:bg-sunken"
                  >
                    {menu.name}
                  </Link>
                  <button
                    type="button"
                    aria-label={`${menu.name} 빼기`}
                    onClick={() => {
                      toggleMenuAndRecord(menu);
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
        </div>
      )}
    </div>
  );
}
