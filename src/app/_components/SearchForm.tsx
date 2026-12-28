import { SearchIcon } from "@/app/explore/_components/icons";

type Props = {
  defaultValue?: string;
  // hero: 홈·검색 화면의 큰 검색창, compact: 머리글 안의 작은 검색창
  size?: "hero" | "compact";
};

export default function SearchForm({ defaultValue, size = "hero" }: Props) {
  const hero = size === "hero";
  return (
    <form action="/search" method="get" role="search" className="flex w-full items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <SearchIcon
          size={hero ? 20 : 18}
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-3 ${hero ? "left-5" : "left-4"}`}
        />
        <input
          name="q"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          defaultValue={defaultValue}
          placeholder="메뉴 이름으로 찾기"
          aria-label="메뉴 이름"
          className={`w-full rounded-chip border border-line bg-surface pr-4 text-ink shadow-card transition-[border-color,box-shadow] placeholder:text-ink-3 focus:border-ink focus:ring-4 focus:ring-ink/8 focus:outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden ${
            hero ? "h-14 pl-13 text-heading" : "h-11 pl-11 text-body"
          }`}
        />
      </div>
      <button
        type="submit"
        className={`shrink-0 rounded-chip bg-ink font-bold text-white transition-colors hover:bg-ink-2 ${
          hero ? "h-14 px-6 text-body" : "h-11 px-4 text-label"
        }`}
      >
        찾기
      </button>
    </form>
  );
}
