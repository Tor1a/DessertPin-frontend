import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChainNotes from "@/app/_components/ChainNotes";
import EmptyNote from "@/app/_components/EmptyNote";
import MenuAreaChips from "@/app/_components/MenuAreaChips";
import MenuIntro from "@/app/_components/MenuIntro";
import MenuTitle from "@/app/_components/MenuTitle";
import ReportForm from "@/app/_components/ReportForm";
import StatusHistory from "@/app/_components/StatusHistory";
import StoreBrowser from "@/app/_components/StoreBrowser";
import TrackingContext from "@/app/_components/TrackingContext";
import TrackView from "@/app/_components/TrackView";
import TrendEvidence from "@/app/_components/TrendEvidence";
import { emptyStoresText } from "@/lib/publicFormat";
import { fetchMenuPlaces, fetchPublicAreas, fetchPublicMenu } from "@/lib/spring";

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
  const [menu, places, allAreas] = await Promise.all([
    fetchPublicMenu(slug),
    fetchMenuPlaces(slug),
    fetchPublicAreas(),
  ]);
  if (!menu || !places) {
    notFound();
  }
  // "N일 전"의 기준 시각. 서버 HTML과 하이드레이션이 같은 값을 쓰도록 한 번만 만든다.
  const now = new Date().toISOString();
  const { areas, stores, chainNotes } = places;
  const emptyText = emptyStoresText(menu.status);
  return (
    <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-6 pb-16 lg:px-8 lg:pt-10">
      <TrackView event={{ type: "MENU_VIEW", menuSlug: menu.slug }} />
      <MenuIntro menu={menu}>
        <MenuTitle menu={menu}>{menu.name}</MenuTitle>
      </MenuIntro>
      <TrendEvidence evidence={menu.evidence} />
      <StatusHistory history={menu.statusHistory} current={menu.status} />
      {stores.length > 0 ? (
        <>
          <nav aria-labelledby="menu-areas" className="mt-5">
            <div className="no-scrollbar -mx-4 flex items-center gap-3 overflow-x-auto px-4 py-1 lg:mx-0 lg:px-0">
              <span id="menu-areas" className="shrink-0 text-caption font-semibold text-ink-3">
                상권
              </span>
              <ul className="flex gap-2 lg:flex-wrap">
                <li className="shrink-0">
                  <span
                    aria-current="page"
                    className="inline-flex h-11 items-center rounded-chip bg-ink px-4 text-label font-bold whitespace-nowrap text-white"
                  >
                    전체
                  </span>
                </li>
                <MenuAreaChips areas={areas} allAreas={allAreas} menuSlug={menu.slug} now={now} />
              </ul>
            </div>
          </nav>
          <p className="mt-2 text-caption text-ink-3">
            상권마다 조사 범위가 달라요. 한 매장이 여러 상권에 함께 나올 수 있어요.
          </p>
          <div className="mt-4">
            <TrackingContext menuSlug={menu.slug}>
              <StoreBrowser stores={stores} sortKeys={["published", "mine"]} now={now} fallbackCenter={null}>
                <ChainNotes notes={chainNotes} />
              </StoreBrowser>
            </TrackingContext>
          </div>
        </>
      ) : (
        <>
          {emptyText && (
            <div className="mt-6 rounded-card border border-line bg-surface shadow-card">
              <EmptyNote title={emptyText} />
            </div>
          )}
          <ChainNotes notes={chainNotes} />
        </>
      )}
      {menu.status !== "ARCHIVED" && (
        <ReportForm menuSlug={menu.slug} areas={allAreas} listedStoreIds={stores.map((s) => s.storeId)} />
      )}
    </main>
  );
}
