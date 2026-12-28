import {
  directionsUrl,
  firstSeenLabel,
  instagramUrl,
  offeringConditions,
  priceLabel,
  verifiedLabel,
} from "@/lib/publicFormat";
import type { PublicStore } from "@/lib/types";

type Props = { store: PublicStore; now: string; distanceText: string | null };

const EXTERNAL_REL = "noopener noreferrer nofollow";

export default function StoreItem({ store, now, distanceText }: Props) {
  return (
    <li id={`store-${store.storeId}`} tabIndex={-1}>
      <h2>{store.name}</h2>
      {store.areas.length > 0 && <p>{store.areas.map((area) => area.name).join(" · ")}</p>}
      <p>{store.address}</p>
      <p>
        {verifiedLabel(store.lastVerifiedAt, now)}
        {store.firstSeenOn && ` · ${firstSeenLabel(store.firstSeenOn, now)}`}
      </p>
      {distanceText && <p>{distanceText}</p>}
      <ul>
        {store.offerings.map((offering, i) => {
          const text = [
            offering.displayName,
            offering.price !== null && priceLabel(offering.price),
            offeringConditions(offering),
          ]
            .filter(Boolean)
            .join(" · ");
          if (!text && !offering.sourceUrl) {
            return null;
          }
          return (
            <li key={i}>
              {text}
              {offering.sourceUrl && (
                <>
                  {text && " "}
                  <a href={offering.sourceUrl} rel={EXTERNAL_REL} target="_blank">
                    근거 보기
                  </a>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <p>
        <a href={directionsUrl(store.name, store.lat, store.lng)} rel={EXTERNAL_REL} target="_blank">
          카카오맵 길찾기
        </a>
        {store.instagramHandle && (
          <>
            {" · "}
            <a href={instagramUrl(store.instagramHandle)} rel={EXTERNAL_REL} target="_blank">
              인스타그램
            </a>
          </>
        )}
      </p>
    </li>
  );
}
