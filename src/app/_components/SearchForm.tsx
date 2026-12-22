export default function SearchForm({ defaultValue }: { defaultValue?: string }) {
  return (
    <form action="/search" method="get">
      <input name="q" defaultValue={defaultValue} placeholder="메뉴 이름으로 찾기" aria-label="메뉴 이름" />
      <button type="submit">찾기</button>
    </form>
  );
}
