import Link from "next/link";
import EmptyNote from "@/app/_components/EmptyNote";
import HomeArrivals from "@/app/_components/HomeArrivals";
import HomeFavorites from "@/app/_components/HomeFavorites";
import MyAreaBar from "@/app/_components/MyAreaBar";
import SearchForm from "@/app/_components/SearchForm";
import { loadAreas, loadHome } from "@/lib/homeMenus";
import { monthDay } from "@/lib/publicFormat";

export const revalidate = 900;

const SECTION_TITLE = "text-title font-bold text-ink";

export default async function Home() {
  const [{ newlyTrending, arrivals, tracking }, areas] = await Promise.all([loadHome(), loadAreas()]);
  const isEmpty = newlyTrending.length === 0 && arrivals.length === 0 && tracking.length === 0;
  return (
    <main className="w-full flex-1">
      <div className="border-b border-line bg-gradient-to-b from-coral-soft/60 to-cream">
        <div className="mx-auto max-w-[1280px] px-4 pt-10 pb-10 lg:px-8 lg:pt-16 lg:pb-14">
          <h1 className="text-display font-extrabold text-ink lg:text-[2.75rem] lg:leading-[1.15]">요즘 뜨는 디저트</h1>
          <div className="mt-5 max-w-2xl lg:mt-7">
            <SearchForm />
          </div>
          <MyAreaBar areas={areas} />
          {areas.length > 0 && <HomeFavorites />}
        </div>
      </div>
      <div className="mx-auto max-w-[1280px] space-y-12 px-4 pt-8 pb-16 lg:space-y-14 lg:px-8 lg:pt-12">
        {isEmpty ? (
          <EmptyNote title="아직 등록된 디저트가 없어요" />
        ) : (
          <>
            <section aria-labelledby="home-new">
              <h2 id="home-new" className={SECTION_TITLE}>
                새로 발견한 디저트
              </h2>
              <div className="mt-4">
                {newlyTrending.length === 0 ? (
                  <EmptyNote compact title="아직 새로 발견한 디저트가 없어요" />
                ) : (
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {newlyTrending.map((menu) => (
                      <li key={menu.slug}>
                        <Link
                          href={`/menus/${menu.slug}`}
                          className="flex h-full min-h-24 flex-col justify-between gap-3 rounded-card border border-line bg-surface p-4 shadow-card transition-[box-shadow,border-color] duration-200 ease-out-soft hover:border-line-strong hover:shadow-card-hover"
                        >
                          <span className="text-heading font-bold text-ink [overflow-wrap:anywhere]">{menu.name}</span>{" "}
                          <span className="text-caption text-ink-3 tabular-nums">{monthDay(menu.trendingAt)} 발견</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
            <HomeArrivals arrivals={arrivals} areas={areas} />
            <section aria-labelledby="home-tracking">
              <h2 id="home-tracking" className={SECTION_TITLE}>
                추적 중인 유행 디저트
              </h2>
              <div className="mt-4">
                {tracking.length === 0 ? (
                  <EmptyNote compact title="아직 추적 중인 유행 디저트가 없어요" />
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {tracking.map((menu) => (
                      <li key={menu.slug}>
                        <Link
                          href={`/menus/${menu.slug}`}
                          className="inline-flex h-11 items-center rounded-chip border border-line-strong bg-surface px-4 text-label font-semibold text-ink transition-colors hover:border-ink hover:bg-sunken"
                        >
                          {menu.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
