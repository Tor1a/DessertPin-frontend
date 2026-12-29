import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import AreaChip from "@/app/_components/AreaChips";
import AreaRequestButton from "@/app/_components/AreaRequestButton";
import ChainNotes from "@/app/_components/ChainNotes";
import EmptyNote from "@/app/_components/EmptyNote";
import KakaoMap from "@/app/_components/KakaoMap";
import MenuTitle from "@/app/_components/MenuTitle";
import ReportForm from "@/app/_components/ReportForm";
import StoreBrowser from "@/app/_components/StoreBrowser";
import TrackingContext from "@/app/_components/TrackingContext";
import TrackView from "@/app/_components/TrackView";
import { areaMenuRobots, emptyStoresText, nearestStoreText } from "@/lib/publicFormat";
import { fetchAreaMenu, fetchPublicMenu } from "@/lib/spring";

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
  // 상권 × 메뉴 응답에는 단계 시작일·공개 사유가 없어 메뉴 단건 응답을 함께 부른다.
  // 단계 줄에만 쓰므로 실패해도 페이지는 그린다.
  const [data, detail] = await Promise.all([
    getAreaMenu(areaSlug, menuSlug),
    fetchPublicMenu(menuSlug).catch(() => null),
  ]);
  if (!data) {
    notFound();
  }
  // "N일 전"의 기준 시각. 서버 HTML과 하이드레이션이 같은 값을 쓰도록 한 번만 만든다.
  const now = new Date().toISOString();
  const { area, menu, stores, chainNotes, nearest, otherAreas = [] } = data;
  const center = { lat: area.centerLat, lng: area.centerLng };
  // 보관한 메뉴는 서버가 제보를 받지 않는다.
  const reportsClosed = menu.status === "ARCHIVED";
  const emptyText = emptyStoresText(menu.status, area.name);
  const nearestText = nearestStoreText(menu.status, nearest);
  // 두 응답은 따로 캐시된다. 단계가 다르면 예전 단계의 시작일·사유를 붙이지 않는다.
  const sameStatus = detail?.status === menu.status ? detail : null;
  const titleMenu = {
    ...menu,
    statusSince: sameStatus?.statusSince ?? null,
    statusReason: sameStatus?.statusReason ?? null,
  };
  return (
    <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-6 pb-16 lg:px-8 lg:pt-10">
      <TrackView event={{ type: "AREA_MENU_VIEW", menuSlug: menu.slug, areaSlug: area.slug }} />
      <MenuTitle menu={titleMenu}>
        {area.name} {menu.name}
      </MenuTitle>
      <nav aria-label="상권" className="mt-5">
        <Link
          href={`/menus/${menu.slug}`}
          className="inline-flex h-11 items-center rounded-chip border border-line-strong bg-surface px-4 text-label font-semibold whitespace-nowrap text-ink transition-colors hover:border-ink hover:bg-sunken"
        >
          전체 상권 보기
        </Link>
      </nav>
      <div className="mt-4">
        {stores.length > 0 ? (
          <TrackingContext menuSlug={menu.slug} areaSlug={area.slug} reportsClosed={reportsClosed}>
            <StoreBrowser
              stores={stores}
              sortKeys={["areaCenter", "published", "mine"]}
              now={now}
              fallbackCenter={center}
            >
              <ChainNotes notes={chainNotes} />
            </StoreBrowser>
          </TrackingContext>
        ) : (
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
            <KakaoMap
              pins={[]}
              fallbackCenter={center}
              className="h-60 w-full shrink-0 overflow-hidden rounded-card border border-line bg-map lg:sticky lg:top-24 lg:order-last lg:h-[min(560px,calc(100dvh-8rem))] lg:w-[55%]"
            />
            <div className="min-w-0 flex-1">
              {(emptyText || nearestText) && (
                <div className="rounded-card border border-line bg-surface shadow-card">
                  <EmptyNote title={emptyText ?? nearestText!}>{emptyText && nearestText}</EmptyNote>
                </div>
              )}
              {!reportsClosed && (
                <AreaRequestButton key={`${area.slug}/${menu.slug}`} areaSlug={area.slug} menuSlug={menu.slug} />
              )}
              {otherAreas.length > 0 && (
                <section aria-labelledby="other-areas" className="mt-6">
                  <h2 id="other-areas" className="text-heading font-bold text-ink">
                    이 메뉴를 파는 다른 상권
                  </h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {otherAreas.map((other) => (
                      <li key={other.slug}>
                        <AreaChip area={other} menuSlug={menu.slug} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <ChainNotes notes={chainNotes} />
            </div>
          </div>
        )}
      </div>
      {!reportsClosed && (
        <ReportForm menuSlug={menu.slug} area={{ slug: area.slug, name: area.name }} listedStoreIds={stores.map((s) => s.storeId)} />
      )}
    </main>
  );
}
