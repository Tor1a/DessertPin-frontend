import { Fragment } from "react";
import Link from "next/link";
import SearchForm from "@/app/_components/SearchForm";
import { loadHome } from "@/lib/homeMenus";
import { monthDay } from "@/lib/publicFormat";

export const revalidate = 900;

export default async function Home() {
  const { newlyTrending, arrivals, tracking } = await loadHome();
  const isEmpty = newlyTrending.length === 0 && arrivals.length === 0 && tracking.length === 0;
  return (
    <main>
      <h1>요즘 뜨는 디저트</h1>
      <SearchForm />
      {isEmpty ? (
        <p>아직 등록된 디저트가 없어요</p>
      ) : (
        <>
          <section>
            <h2>새로 발견한 디저트</h2>
            {newlyTrending.length === 0 ? (
              <p>아직 새로 발견한 디저트가 없어요</p>
            ) : (
              <ul>
                {newlyTrending.map((menu) => (
                  <li key={menu.slug}>
                    <Link href={`/menus/${menu.slug}`}>{menu.name}</Link> {monthDay(menu.trendingAt)} 발견
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2>우리 동네에 새로 들어온 디저트</h2>
            {arrivals.length === 0 ? (
              <p>아직 새로 들어온 판매처가 없어요</p>
            ) : (
              arrivals.map((area) => (
                <Fragment key={area.areaSlug}>
                  <h3>{area.areaName}</h3>
                  <ul>
                    {area.entries.map((entry) => (
                      <li key={`${entry.date}/${entry.menuSlug}`}>
                        <Link href={`/${area.areaSlug}/${entry.menuSlug}`}>
                          {monthDay(entry.date)}  {entry.menuName}  개인 매장 {entry.storeCount}곳 신규 확인
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Fragment>
              ))
            )}
          </section>
          <section>
            <h2>추적 중인 유행 디저트</h2>
            {tracking.length === 0 ? (
              <p>아직 추적 중인 유행 디저트가 없어요</p>
            ) : (
              <p>
                {tracking.map((menu, i) => (
                  <Fragment key={menu.slug}>
                    {i > 0 && " · "}
                    <Link href={`/menus/${menu.slug}`}>{menu.name}</Link>
                  </Fragment>
                ))}
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
