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
  everPublished: boolean;
  lastCheckedAt: string | null;
  areaIds: number[];
};

export type CheckResult = 'FOUND' | 'NOT_FOUND' | 'ENDED' | 'INCONCLUSIVE';
export type SourceType = 'PUBLIC_POST' | 'OWNER_SUBMISSION' | 'VISIT';
export type HiddenReason = 'STALE' | 'ADMIN';
export type PurchaseMode = 'UNKNOWN' | 'WALK_IN' | 'RESERVATION' | 'DELIVERY_ONLY';
export type SurveyListing = {
  storeMenuId: string;
  menuId: number;
  active: boolean;
  hiddenReason: HiddenReason | null;
  lastVerifiedAt: string | null;
  purchaseMode: PurchaseMode;
  saleNote: string | null;
};
export type SurveyStore = {
  id: string;
  name: string;
  instagramHandle: string | null;
  checkTier: CheckTier;
  lastCheckedAt: string | null;
  dueAt: string | null;
  results: Record<string, { result: CheckResult; checkedAt: string }>;
  listings: SurveyListing[];
};
export type SurveyData = {
  menus: { id: number; name: string; status: MenuStatus }[];
  stores: SurveyStore[];
};

export type TermRelation = 'ALIAS' | 'RELATED_BRAND';
export type SignalType = 'SUPPLY' | 'EXTERNAL_DEMAND' | 'INTERNAL_DEMAND' | 'OBSERVATION';
export type MenuTerm = { id: number; term: string; relation: TermRelation };
export type MenuSignal = {
  id: number;
  signalType: SignalType;
  sourceKey: string | null;
  evidenceUrl: string | null;
  note: string | null;
  observedAt: string;
};
export type AdminMenuDetail = {
  id: number;
  slug: string;
  name: string;
  status: MenuStatus;
  detectedAt: string | null;
  trendingAt: string | null;
  firstSignalAt: string | null;
  terms: MenuTerm[];
  signals: MenuSignal[];
  qualifiedSignalTypes: SignalType[];
  promotable: boolean;
  trend: MenuTrend | null;
};

export type MenuTrend = {
  source: string;
  fetchedAt: string;
  startDate: string;
  endDate: string;
  recentAvg: number;
  baselineAvg: number;
  riseRatio: number | null;
  rising: boolean;
  weeklyAverages: number[];
  keywords: string[];
  signalRecorded: boolean;
};

export type Discovery = {
  id: number;
  term: string;
  recentPosts: number;
  previousPosts: number;
  firstSeenDate: string;
  exampleTitles: string[];
};
export type DiscoveryRun = {
  startedAt: string;
  finishedAt: string | null;
  postsFetched: number;
  newPosts: number;
  termsClassified: number;
  collectStatus: 'OK' | 'SKIPPED' | 'RATE_LIMITED' | 'AUTH_FAILED' | 'FAILED';
  classifyStatus: 'OK' | 'SKIPPED' | 'FAILED';
};
export type DiscoveryList = {
  running: boolean;
  minPosts: number;
  lastRun: DiscoveryRun | null;
  items: Discovery[];
};
