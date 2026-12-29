"use client";

import StoreChangeForm from "@/app/_components/StoreChangeForm";
import { useTracking } from "@/app/_components/TrackingContext";
import { CheckIcon, NavigationIcon } from "@/app/explore/_components/icons";
import { clickedControl } from "@/lib/cardSelect";
import { firstSeenLabel, priceLabel, PURCHASE_MODE_LABELS, verifiedLabel } from "@/lib/publicFormat";
import { isStale, offeringRows, purchaseActions, storeModeLabels } from "@/lib/purchaseGuide";
import type { PublicStore, PurchaseMode } from "@/lib/types";
import { actionEventType, sendUsage } from "@/lib/usage";

type Props = {
  store: PublicStore;
  now: string;
  distanceText: string | null;
  selected?: boolean;
  // 카드의 빈 곳을 누르면 지도에서 이 매장을 고른다.
  onSelect?: () => void;
};

const EXTERNAL_REL = "noopener noreferrer nofollow";

// 구매 방식마다 칩 색을 다르게 둔다. 색만으로 뜻을 전하지 않도록 글자를 함께 쓴다.
const MODE_CHIP: Record<PurchaseMode, string> = {
  RESERVATION: "bg-coral-soft text-coral-deep",
  WALK_IN: "bg-pistachio-soft text-pistachio-ink",
  DELIVERY_ONLY: "bg-sunken text-ink-2",
  UNKNOWN: "",
};

const LINK_BUTTON =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-chip px-4 text-label font-bold transition-colors";

function ModeChip({ mode }: { mode: PurchaseMode }) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-chip px-2.5 text-micro font-semibold whitespace-nowrap ${MODE_CHIP[mode]}`}
    >
      {PURCHASE_MODE_LABELS[mode]}
    </span>
  );
}

export default function StoreItem({ store, now, distanceText, selected = false, onSelect }: Props) {
  const modeLabels = storeModeLabels(store.offerings);
  const { actions, note } = purchaseActions(store);
  const tracking = useTracking();
  return (
    <li
      id={`store-${store.storeId}`}
      tabIndex={-1}
      data-selected={selected || undefined}
      onClick={(e) => {
        if (onSelect && !clickedControl(e.target, e.currentTarget)) {
          onSelect();
        }
      }}
      className={`scroll-mt-24 rounded-card border bg-surface p-4 transition-[box-shadow,border-color] duration-200 ease-out-soft lg:p-5 ${
        selected ? "border-coral shadow-card-hover ring-2 ring-coral/30" : "border-line shadow-card"
      }`}
    >
      <h2 className="text-heading font-bold text-ink [overflow-wrap:anywhere]">{store.name}</h2>
      {modeLabels.length > 0 && (
        <p className="mt-1.5 flex flex-wrap gap-1.5">
          {modeLabels.map((label) => (
            <ModeChip
              key={label}
              mode={store.offerings.find((o) => PURCHASE_MODE_LABELS[o.purchaseMode] === label)!.purchaseMode}
            />
          ))}
        </p>
      )}
      {store.areas.length > 0 && (
        <p className="mt-0.5 text-caption font-semibold text-ink-2">{store.areas.map((area) => area.name).join(" · ")}</p>
      )}
      <p className="mt-0.5 text-caption text-ink-3 [overflow-wrap:anywhere]">{store.address}</p>
      <p className="mt-2 inline-flex items-center gap-1 text-caption text-pistachio-ink tabular-nums">
        <CheckIcon size={14} strokeWidth={2.4} />
        <span>
          {verifiedLabel(store.lastVerifiedAt, now)}
          {store.firstSeenOn && <span className="text-ink-3">{` · ${firstSeenLabel(store.firstSeenOn, now)}`}</span>}
        </span>
      </p>
      {isStale(store.lastVerifiedAt, now) && (
        <p className="mt-0.5 text-caption font-semibold text-coral-ink">
          확인한 지 오래됐어요 · 방문 전에 매장에 확인해 주세요
        </p>
      )}
      {distanceText && <p className="mt-0.5 text-caption text-ink-2 tabular-nums">{distanceText}</p>}
      <Offerings store={store} />
      {note && <p className="mt-4 text-caption text-ink-2 [overflow-wrap:anywhere]">{note}</p>}
      <p className={`${note ? "mt-2" : "mt-4"} flex flex-wrap gap-2`}>
        {actions.map((action, i) => (
          <a
            key={action.kind}
            href={action.href}
            rel={EXTERNAL_REL}
            target="_blank"
            onClick={() => {
              if (tracking) {
                const { menuSlug, areaSlug } = tracking;
                sendUsage({ type: actionEventType(action.kind), menuSlug, areaSlug, storeId: store.storeId });
              }
            }}
            className={`${LINK_BUTTON} ${
              i === 0 ? "bg-ink text-white hover:bg-ink-2" : "border border-line-strong bg-surface text-ink hover:bg-sunken"
            }`}
          >
            {action.kind === "directions" && <NavigationIcon size={16} />}
            {action.label}
          </a>
        ))}
      </p>
      {tracking?.areaSlug && !tracking.reportsClosed && <StoreChangeForm menuSlug={tracking.menuSlug} storeId={store.storeId} />}
    </li>
  );
}

function Offerings({ store }: { store: PublicStore }) {
  const rows = offeringRows(store.offerings);
  if (rows.length === 0) {
    return null;
  }
  return (
    <ul className="mt-3 divide-y divide-line border-y border-line">
      {rows.map(({ offering, modeLabel }, i) => {
        return (
          <li key={i} className="py-2.5">
            {(offering.displayName || offering.price !== null) && (
              <p className="flex items-baseline justify-between gap-3 text-body">
                <span className="min-w-0 text-ink [overflow-wrap:anywhere]">{offering.displayName}</span>
                {offering.price !== null && (
                  <span className="shrink-0 font-bold text-ink tabular-nums">{priceLabel(offering.price)}</span>
                )}
              </p>
            )}
            {(modeLabel || offering.saleNote || offering.sourceUrl) && (
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-caption">
                {modeLabel && <ModeChip mode={offering.purchaseMode} />}{" "}
                {offering.saleNote && <span className="min-w-0 font-semibold text-ink [overflow-wrap:anywhere]">{offering.saleNote}</span>}{" "}
                {offering.sourceUrl && (
                  <a
                    href={offering.sourceUrl}
                    rel={EXTERNAL_REL}
                    target="_blank"
                    className="-my-2.5 inline-flex min-h-11 items-center rounded-sm font-semibold text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink"
                  >
                    근거 보기
                  </a>
                )}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
