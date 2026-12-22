import { ExploreApp, type PreviewState } from "./_components/ExploreApp";

/** 디자인 시안 화면. 더미 데이터로 그리며, ?state=loading|empty 로 상태를 고정해 볼 수 있다. */
export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const { state } = await searchParams;
  const preview: PreviewState = state === "loading" || state === "empty" ? state : null;
  return <ExploreApp preview={preview} />;
}
