import type { Metadata } from "next";
import Link from "next/link";
import SearchForm from "@/app/_components/SearchForm";
import { STATUS_LABELS } from "@/lib/publicFormat";
import { parseSearchInput } from "@/lib/searchInput";
import { searchMenus } from "@/lib/spring";

// 검색은 요청마다 기록되어야 하므로 캐시하지 않는다.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "검색 - 디저트핀",
  robots: { index: false, follow: true },
};

const LENGTH_GUIDE = "검색어는 2자 이상 30자 이하로 입력해 주세요";

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const input = parseSearchInput((await searchParams).q);
  return (
    <main>
      <SearchForm
        key={input.kind === "empty" ? "" : input.q}
        defaultValue={input.kind === "empty" ? "" : input.q}
      />
      {input.kind === "too-long" && <p>{LENGTH_GUIDE}</p>}
      {input.kind === "ok" && <Results q={input.q} />}
    </main>
  );
}

async function Results({ q }: { q: string }) {
  const { query, results } = await searchMenus(q);
  if (query === null) {
    return <p>{LENGTH_GUIDE}</p>;
  }
  if (results.length === 0) {
    return <p>{`'${q}'에 해당하는 메뉴를 아직 찾지 못했어요`}</p>;
  }
  return (
    <>
      <h1>{`"${q}" 검색 결과`}</h1>
      <ul>
        {results.map((menu) => (
          <li key={menu.slug}>
            <Link href={`/menus/${menu.slug}`}>{menu.name}</Link>{" "}
            {menu.status !== "CANDIDATE" && STATUS_LABELS[menu.status]}
          </li>
        ))}
      </ul>
    </>
  );
}
