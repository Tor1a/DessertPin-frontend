import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import ChainNotes from "@/app/_components/ChainNotes";
import StoreBrowser from "@/app/_components/StoreBrowser";
import { emptyStoresText, monthDay, STATUS_LABELS } from "@/lib/publicFormat";
import { fetchMenuPlaces, fetchPublicMenu } from "@/lib/spring";

export const revalidate = 1800;

// 빌드 때는 아무것도 만들지 않고 첫 요청 때 생성한다. 빌드 때 없던 slug도 허용(dynamicParams 기본값 true).
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const menu = await fetchPublicMenu(slug);
  return { title: menu ? menu.name : "디저트핀" };
}

export default async function MenuPage({ params }: Props) {
  const { slug } = await params;
  const [menu, places] = await Promise.all([fetchPublicMenu(slug), fetchMenuPlaces(slug)]);
  if (!menu || !places) {
    notFound();
  }
  // "N일 전"의 기준 시각. 서버 HTML과 하이드레이션이 같은 값을 쓰도록 한 번만 만든다.
  const now = new Date().toISOString();
  const { areas, stores, chainNotes } = places;
  const emptyText = emptyStoresText(menu.status);
  return (
    <main>
      <h1>{menu.name}</h1>
      <p>
        {menu.status !== "CANDIDATE" && STATUS_LABELS[menu.status]}
        {menu.trendingAt && ` · ${monthDay(menu.trendingAt)} 발견`}
      </p>
      {stores.length > 0 ? (
        <>
          <p>
            상권: 전체
            {areas.map((area) => (
              <Fragment key={area.slug}>
                {" · "}
                <Link href={`/${area.slug}/${menu.slug}`}>
                  {area.name} {area.storeCount}
                </Link>
              </Fragment>
            ))}
          </p>
          <StoreBrowser stores={stores} sortKeys={["published", "mine"]} now={now} fallbackCenter={null} />
        </>
      ) : (
        emptyText && <p>{emptyText}</p>
      )}
      <ChainNotes notes={chainNotes} />
    </main>
  );
}
