export type MenuStatus = 'CANDIDATE' | 'TRENDING' | 'STEADY' | 'FADING' | 'ARCHIVED';
export type PublicMenu = { slug: string; name: string; status: MenuStatus };
export type AdminMenu = {
  id: number;
  slug: string;
  name: string;
  status: MenuStatus;
  detectedAt: string | null;
  trendingAt: string | null;
};

export type StoreType = 'UNKNOWN' | 'INDEPENDENT' | 'CHAIN' | 'CONVENIENCE';
export type CheckTier = 'FREQUENT' | 'WEEKLY' | 'MONTHLY';
export type StoreStatus = 'ACTIVE' | 'TEMP_CLOSED' | 'CLOSED';
export type Area = { id: number; slug: string; name: string; centerLat: number; centerLng: number };
export type AdminStore = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  instagramHandle: string | null;
  storeType: StoreType;
  checkTier: CheckTier;
  status: StoreStatus;
  published: boolean;
  lastCheckedAt: string | null;
  areaIds: number[];
};
