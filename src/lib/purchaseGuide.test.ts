import { describe, expect, it } from "vitest";
import { directionsUrl, instagramUrl } from "./publicFormat";
import {
  STALE_DAYS,
  isStale,
  offeringRows,
  purchaseActions,
  purchaseKind,
  safeOrderUrl,
  storeModeLabels,
} from "./purchaseGuide";
import type { PublicOffering, PurchaseMode } from "./types";

const offering = (purchaseMode: PurchaseMode): PublicOffering => ({
  displayName: null,
  price: null,
  purchaseMode,
  saleNote: null,
  sourceUrl: null,
});
const offerings = (...modes: PurchaseMode[]) => modes.map(offering);

const store = (
  mode: PurchaseMode,
  orderUrl: string | null,
  instagramHandle: string | null,
) => ({
  name: "달콤가게",
  lat: 37.5,
  lng: 127,
  instagramHandle,
  orderUrl,
  offerings: offerings(mode),
});

describe("purchaseKind", () => {
  it.each([
    [["WALK_IN", "RESERVATION"], "WALK_IN"],
    [["RESERVATION"], "RESERVATION"],
    [["RESERVATION", "DELIVERY_ONLY"], "RESERVATION"],
    [["DELIVERY_ONLY"], "DELIVERY"],
    [["UNKNOWN"], "WALK_IN"],
    [[], "WALK_IN"],
    [["UNKNOWN", "DELIVERY_ONLY"], "DELIVERY"],
  ] as [PurchaseMode[], string][])("%j → %s", (modes, expected) => {
    expect(purchaseKind(offerings(...modes))).toBe(expected);
  });
});

describe("safeOrderUrl", () => {
  it.each(["https://a.kr/x", "http://a.kr", "HTTPS://A.KR"])(
    "%s는 그대로 쓴다",
    (url) => {
      expect(safeOrderUrl(url)).toBe(url);
    },
  );

  it.each(["javascript:alert(1)", "ftp://x", "   ", null])(
    "%j는 쓰지 않는다",
    (url) => {
      expect(safeOrderUrl(url)).toBeNull();
    },
  );
});

describe("storeModeLabels", () => {
  it("정해진 순서로, 중복과 UNKNOWN 없이", () => {
    expect(
      storeModeLabels(
        offerings("RESERVATION", "WALK_IN", "RESERVATION", "UNKNOWN"),
      ),
    ).toEqual(["방문 구매", "예약 필수"]);
    expect(storeModeLabels(offerings("DELIVERY_ONLY", "WALK_IN"))).toEqual([
      "방문 구매",
      "배달 전용",
    ]);
    expect(storeModeLabels(offerings("UNKNOWN"))).toEqual([]);
  });
});

describe("offeringRows", () => {
  const row = (
    purchaseMode: PurchaseMode,
    extra: Partial<PublicOffering> = {},
  ): PublicOffering => ({
    ...offering(purchaseMode),
    ...extra,
  });
  const modeLabels = (...rows: PublicOffering[]) =>
    offeringRows(rows).map((r) => r.modeLabel);

  it("purchaseModeShownOnce", () => {
    expect(offeringRows([row("WALK_IN")])).toEqual([]);
    expect(offeringRows([row("RESERVATION"), row("RESERVATION")])).toEqual([]);
    expect(
      modeLabels(row("WALK_IN", { displayName: "두바이 쿠키", price: 6500 })),
    ).toEqual([null]);
  });

  it("extraInfoOnly", () => {
    const reserve = row("RESERVATION", { saleNote: "하루 전까지 예약" });
    const weekend = row("WALK_IN", { saleNote: "금·토만 판매" });
    const source = row("DELIVERY_ONLY", { sourceUrl: "https://a.kr/post" });
    expect(offeringRows([reserve])).toEqual([
      { offering: reserve, modeLabel: null },
    ]);
    expect(offeringRows([weekend])).toEqual([
      { offering: weekend, modeLabel: null },
    ]);
    expect(offeringRows([source])).toEqual([
      { offering: source, modeLabel: null },
    ]);
  });

  // 방식이 섞이면 어느 상품이 어느 방식인지가 위쪽 배지에는 없는 정보다.
  it("한 매장에 방식이 섞이면 상품·안내가 있는 줄에는 방식을 적는다", () => {
    expect(
      modeLabels(
        row("WALK_IN", { displayName: "쿠키" }),
        row("RESERVATION", { price: 30000 }),
      ),
    ).toEqual(["방문 구매", "예약 필수"]);
    expect(
      modeLabels(
        row("WALK_IN"),
        row("RESERVATION", { saleNote: "하루 전까지 예약" }),
      ),
    ).toEqual(["예약 필수"]);
    expect(
      modeLabels(
        row("UNKNOWN", { displayName: "쿠키" }),
        row("WALK_IN", { displayName: "케이크" }),
      ),
    ).toEqual([null, "방문 구매"]);
  });

  it("방식이 섞인 매장은 근거 링크만 있는 줄에도 방식을 적는다", () => {
    const source = { sourceUrl: "https://a.kr/post" };
    expect(
      modeLabels(row("WALK_IN", source), row("RESERVATION", source)),
    ).toEqual(["방문 구매", "예약 필수"]);
  });
});

describe("purchaseActions", () => {
  const URL = "https://a.kr/order";

  it.each([
    [
      "예약 + 링크 + 인스타",
      "RESERVATION",
      URL,
      "cafe",
      ["예약하기", "카카오맵 길찾기", "인스타그램"],
      null,
    ],
    [
      "예약 + 인스타",
      "RESERVATION",
      null,
      "cafe",
      ["인스타그램에서 예약 방법 보기", "카카오맵 길찾기"],
      null,
    ],
    [
      "예약 + 없음",
      "RESERVATION",
      null,
      null,
      ["카카오맵 길찾기"],
      "예약 방법은 매장에 문의해 주세요",
    ],
    [
      "배달 + 링크",
      "DELIVERY_ONLY",
      URL,
      null,
      ["주문하기", "카카오맵 길찾기"],
      null,
    ],
    [
      "배달 + 링크 + 인스타",
      "DELIVERY_ONLY",
      URL,
      "cafe",
      ["주문하기", "카카오맵 길찾기", "인스타그램"],
      null,
    ],
    [
      "배달 + 인스타",
      "DELIVERY_ONLY",
      null,
      "cafe",
      ["카카오맵 길찾기", "인스타그램"],
      "배달앱에서 '달콤가게' 매장을 검색해 주세요",
    ],
    [
      "방문 + 링크 + 인스타",
      "WALK_IN",
      URL,
      "cafe",
      ["카카오맵 길찾기", "예약·주문 링크", "인스타그램"],
      null,
    ],
    [
      "방문 + 위험한 링크",
      "WALK_IN",
      "javascript:alert(1)",
      null,
      ["카카오맵 길찾기"],
      null,
    ],
  ] as [
    string,
    PurchaseMode,
    string | null,
    string | null,
    string[],
    string | null,
  ][])("%s", (_, mode, orderUrl, handle, labels, note) => {
    const result = purchaseActions(store(mode, orderUrl, handle));
    expect(result.actions.map((a) => a.label)).toEqual(labels);
    expect(result.note).toBe(note);
  });

  it("링크 주소와 종류", () => {
    expect(purchaseActions(store("RESERVATION", URL, "cafe")).actions).toEqual([
      { kind: "order", label: "예약하기", href: URL },
      {
        kind: "directions",
        label: "카카오맵 길찾기",
        href: directionsUrl("달콤가게", 37.5, 127),
      },
      { kind: "instagram", label: "인스타그램", href: instagramUrl("cafe") },
    ]);
    expect(
      purchaseActions(store("RESERVATION", null, "cafe")).actions[0],
    ).toEqual({
      kind: "instagram",
      label: "인스타그램에서 예약 방법 보기",
      href: instagramUrl("cafe"),
    });
  });
});

const NOW = "2026-12-28T03:00:00Z";

describe("isStale", () => {
  it.each([
    ["2026-11-28T03:00:00Z", true],
    ["2026-11-29T03:00:00Z", false],
    ["2026-11-28T14:59:00Z", true],
    ["2026-11-28T15:00:00Z", false],
  ])("%s → %s", (at, expected) => {
    expect(STALE_DAYS).toBe(30);
    expect(isStale(at, NOW)).toBe(expected);
  });
});
