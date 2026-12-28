import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import ChainNotes from "@/app/_components/ChainNotes";
import KakaoMap from "@/app/_components/KakaoMap";
import StoreBrowser from "@/app/_components/StoreBrowser";
import {
  areaMenuRobots,
  emptyStoresText,
  monthDay,
  nearestStoreText,
  STATUS_LABELS,
} from "@/lib/publicFormat";
import { fetchAreaMenu } from "@/lib/spring";

export const revalidate = 1800;

// 빌드 때는 아무것도 만들지 않고 첫 요청 때 생성한다.
export async function generateStaticParams() {
  return [];
}

// generateMetadata와 페이지가 같은 데이터를 한 번만 부른다.
const getAreaMenu = cache(fetchAreaMenu);

type Props = PageProps<"/[areaSlug]/[menuSlug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { areaSlug, menuSlug } = await params;
  const data = await getAreaMenu(areaSlug, menuSlug);
  if (!data) {
    return { title: "디저트핀" };
  }
  return {
    title: `${data.area.name} ${data.menu.name}`,
    robots: areaMenuRobots(data.stores.length),
  };
}

export default async function AreaMenuPage({ params }: Props) {
  const { areaSlug, menuSlug } = await params;
  const data = await getAreaMenu(areaSlug, menuSlug);
  if (!data) {
    notFound();
  }
  // "N일 전"의 기준 시각. 서버 HTML과 하이드레이션이 같은 값을 쓰도록 한 번만 만든다.
  const now = new Date().toISOString();
  const { area, menu, stores, chainNotes, nearest } = data;
  const center = { lat: area.centerLat, lng: area.centerLng };
  const emptyText = emptyStoresText(menu.status, area.name);
  const nearestText = nearestStoreText(menu.status, nearest);
  return (
    <main>
      <h1>
        {area.name} {menu.name}
      </h1>
      <p>
        {menu.status !== "CANDIDATE" && STATUS_LABELS[menu.status]}
        {menu.trendingAt && ` · ${monthDay(menu.trendingAt)} 발견`}
      </p>
      <p>
        <Link href={`/menus/${menu.slug}`}>전체 상권 보기</Link>
      </p>
      {stores.length > 0 ? (
        <StoreBrowser
          stores={stores}
          sortKeys={["areaCenter", "published", "mine"]}
          now={now}
          fallbackCenter={center}
        />
      ) : (
        <>
          {emptyText && <p>{emptyText}</p>}
          {nearestText && <p>{nearestText}</p>}
          <KakaoMap pins={[]} fallbackCenter={center} />
        </>
      )}
      <ChainNotes notes={chainNotes} />
    </main>
  );
}
