import Link from "next/link";
import EmptyNote from "@/app/_components/EmptyNote";
import SearchForm from "@/app/_components/SearchForm";
import { loadHome } from "@/lib/homeMenus";
import { monthDay } from "@/lib/publicFormat";

export const revalidate = 900;

const SECTION_TITLE = "text-title font-bold text-ink";

export default async function Home() {
  const { newlyTrending, arrivals, tracking } = await loadHome();
  const isEmpty = newlyTrending.length === 0 && arrivals.length === 0 && tracking.length === 0;
  return (
    <main className="w-full flex-1">
      <div className="border-b border-line bg-gradient-to-b from-coral-soft/60 to-cream">
        <div className="mx-auto max-w-[1280px] px-4 pt-10 pb-10 lg:px-8 lg:pt-16 lg:pb-14">
          <h1 className="text-display font-extrabold text-ink lg:text-[2.75rem] lg:leading-[1.15]">요즘 뜨는 디저트</h1>
          <div className="mt-5 max-w-2xl lg:mt-7">
            <SearchForm />
          </div>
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
            <section aria-labelledby="home-arrivals">
              <h2 id="home-arrivals" className={SECTION_TITLE}>
                우리 동네에 새로 들어온 디저트
              </h2>
              <div className="mt-4">
                {arrivals.length === 0 ? (
                  <EmptyNote compact title="아직 새로 들어온 판매처가 없어요" />
                ) : (
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-4">
                    {arrivals.map((area) => (
                      <article
                        key={area.areaSlug}
                        className="rounded-card border border-line bg-surface px-4 pt-4 pb-2 shadow-card"
                      >
                        <h3 className="text-heading font-bold text-ink">{area.areaName}</h3>
                        <ul className="mt-2 divide-y divide-line">
                          {area.entries.map((entry) => (
                            <li key={`${entry.date}/${entry.menuSlug}`}>
                              <Link
                                href={`/${area.areaSlug}/${entry.menuSlug}`}
                                className="-mx-2 flex min-h-12 flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-control px-2 py-3 transition-colors hover:bg-sunken"
                              >
                                <span className="w-[4.75rem] shrink-0 text-caption whitespace-nowrap text-ink-3 tabular-nums">
                                  {monthDay(entry.date)}
                                </span>{" "}
                                <span className="min-w-0 flex-1 font-semibold text-ink [overflow-wrap:anywhere]">{entry.menuName}</span>{" "}
                                <span className="text-caption text-pistachio-ink tabular-nums">
                                  개인 매장 {entry.storeCount}곳 신규 확인
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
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
