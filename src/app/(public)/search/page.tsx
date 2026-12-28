import type { Metadata } from "next";
import Link from "next/link";
import EmptyNote from "@/app/_components/EmptyNote";
import SearchForm from "@/app/_components/SearchForm";
import StatusBadge from "@/app/_components/StatusBadge";
import { parseSearchInput } from "@/lib/searchInput";
import { searchMenus } from "@/lib/spring";

// 검색은 요청마다 기록되어야 하므로 캐시하지 않는다.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "검색 - 디저트핀",
  robots: { index: false, follow: true },
};

const LENGTH_GUIDE = "검색어는 2자 이상 30자 이하로 입력해 주세요";
const TITLE = "text-title font-bold text-ink lg:text-[1.625rem]";

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const input = parseSearchInput((await searchParams).q);
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-16 lg:px-8 lg:pt-10">
      <SearchForm
        key={input.kind === "empty" ? "" : input.q}
        defaultValue={input.kind === "empty" ? "" : input.q}
      />
      <div className="mt-8">
        {input.kind === "ok" ? (
          <Results q={input.q} />
        ) : (
          <>
            <h1 className={TITLE}>검색</h1>
            {input.kind === "too-long" && <Guide />}
          </>
        )}
      </div>
    </main>
  );
}

function Guide() {
  return (
    <p role="alert" className="mt-4 rounded-card bg-coral-soft px-4 py-3 text-label font-semibold text-coral-deep">
      {LENGTH_GUIDE}
    </p>
  );
}

async function Results({ q }: { q: string }) {
  const { query, results } = await searchMenus(q);
  if (query === null) {
    return (
      <>
        <h1 className={TITLE}>검색</h1>
        <Guide />
      </>
    );
  }
  return (
    <>
      <h1 className={`${TITLE} [overflow-wrap:anywhere]`}>{`"${q}" 검색 결과`}</h1>
      {results.length === 0 ? (
        <div className="mt-4">
          <EmptyNote title={`'${q}'에 해당하는 메뉴를 아직 찾지 못했어요`} />
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {results.map((menu) => (
            <li key={menu.slug}>
              <Link
                href={`/menus/${menu.slug}`}
                className="flex min-h-16 items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3 shadow-card transition-[box-shadow,border-color] duration-200 ease-out-soft hover:border-line-strong hover:shadow-card-hover"
              >
                <span className="min-w-0 text-heading font-bold text-ink [overflow-wrap:anywhere]">{menu.name}</span>{" "}
                <StatusBadge status={menu.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
