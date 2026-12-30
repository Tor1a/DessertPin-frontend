import type { ChangeField, ReportKind } from './report';

export type MenuStatus = 'CANDIDATE' | 'TRENDING' | 'STEADY' | 'FADING' | 'ARCHIVED';
export type PublicMenu = { slug: string; name: string; status: MenuStatus; trendingAt: string | null };
export type SearchWeek = { from: string; to: string; avg: number };
export type SearchEvidence = {
  recentAvg: number;
  baselineAvg: number;
  riseRatio: number | null;
  recentFrom: string;
  recentTo: string;
  source: string;
  weekly: SearchWeek[];
};
export type MenuEvidence = { search: SearchEvidence | null; newLaunchStoreCount: number; newLaunchWindowDays: number };
export type MenuPhoto = { url: string; credit: string };
export type PublicStatusChange = {
  status: Exclude<MenuStatus, 'CANDIDATE'>;
  changedAt: string;
  reason: string | null;
  firstPublic: boolean;
};
export type PublicMenuDetail = PublicMenu & {
  description: string | null;
  ingredients: string[];
  textures: string[];
  photo: MenuPhoto | null;
  statusSince: string | null;
  statusReason: string | null;
  evidence: MenuEvidence | null;
  statusHistory: PublicStatusChange[];
};
export type AdminMenu = {
  id: number;
  slug: string;
  name: string;
  status: MenuStatus;
  detectedAt: string | null;
  trendingAt: string | null;
  progress: SignalProgress | null;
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
  orderUrl: string | null;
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
  verifiedBy: 'MANUAL' | 'AUTO' | null;
  purchaseMode: PurchaseMode;
  saleNote: string | null;
};
export type TodoReason = 'AUTO_HIDDEN' | 'REPORT' | 'FREQUENT';
// 승인된 제보로 다시 확인해야 하는 매장·메뉴
export type Recheck = { menuId: number; menuName: string; kind: ReportKind; requestedAt: string };
export type DashboardRecheck = {
  storeId: string;
  storeName: string;
  menuName: string;
  kind: ReportKind;
  requestedAt: string;
};
export type SurveyStore = {
  id: string;
  name: string;
  instagramHandle: string | null;
  checkTier: CheckTier;
  lastCheckedAt: string | null;
  lastPartialCheckedAt: string | null;
  dueAt: string | null;
  results: Record<string, { result: CheckResult; checkedAt: string }>;
  listings: SurveyListing[];
  rechecks?: Recheck[];
  todoReasons: TodoReason[];
};
export type SurveyCounts = { unchecked: number; overdue: number; total: number; todo: number };
export type SurveyData = {
  menus: { id: number; name: string; status: MenuStatus }[];
  stores: SurveyStore[];
  counts: SurveyCounts;
};

export type TermRelation = 'ALIAS' | 'RELATED_BRAND';
export type SignalType = 'SUPPLY' | 'EXTERNAL_DEMAND' | 'INTERNAL_DEMAND' | 'OBSERVATION';
export type MenuTerm = { id: number; term: string; relation: TermRelation };
export type SignalStanding = 'COUNTED' | 'EXPIRED' | 'DUPLICATE';
export type MenuSignal = {
  id: number;
  signalType: SignalType;
  sourceKey: string | null;
  evidenceUrl: string | null;
  note: string | null;
  observedAt: string;
  standing: SignalStanding;
  expiresAt: string | null;
  duplicateOfId: number | null;
};
export type TypeProgress = {
  type: SignalType;
  counted: number;
  required: number;
  qualified: boolean;
  earliestExpiry: string | null;
};
export type SignalProgress = { types: TypeProgress[]; typesNeeded: number; promotable: boolean };
export type SearchOrigin = {
  query: string;
  action: SearchDecisionAction;
  decidedAt: string;
  searchesAtDecision: number;
};
export type DiscoveryOrigin = {
  term: string;
  decision: 'PENDING' | 'REGISTERED' | 'MERGED' | 'DISMISSED';
  firstSeenDate: string;
  postCount: number;
};
export type MenuOrigins = { searches: SearchOrigin[]; discoveries: DiscoveryOrigin[] };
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
  description: string | null;
  ingredients: string[];
  textures: string[];
  photo: MenuPhoto | null;
  statusReason: string | null;
  chainNotes: AdminChainNote[];
  progress: SignalProgress | null;
  origins: MenuOrigins;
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

export type LatLng = { lat: number; lng: number };
export type AreaRef = { slug: string; name: string };
// 공개 상권 목록의 한 줄. region은 상권에 속한 매장 주소로 정한 지역(서울, 경기 등), 매장이 없으면 '기타'
export type PublicArea = AreaRef & { region: string };
export type AreaCount = AreaRef & { storeCount: number; latestFirstSeenOn: string | null };
export type PublicOffering = { displayName: string | null; price: number | null; purchaseMode: PurchaseMode; saleNote: string | null; sourceUrl: string | null };
export type PublicStore = { storeId: string; name: string; address: string; lat: number; lng: number; instagramHandle: string | null; orderUrl: string | null; areas: AreaRef[]; lastVerifiedAt: string; firstSeenOn: string | null; publishedAt: string; distanceMeters: number | null; offerings: PublicOffering[] };
export type ChainMatchType = 'SAME' | 'SIMILAR';
export type ChainNote = { brandName: string; productName: string | null; matchType: ChainMatchType; sourceUrl: string; checkedOn: string };
export type AdminChainNote = ChainNote & { id: number };
export type MenuPlaces = { areas: AreaCount[]; stores: PublicStore[]; chainNotes: ChainNote[] };
export type AreaMenuData = { area: AreaRef & { centerLat: number; centerLng: number }; menu: PublicMenu; stores: PublicStore[]; chainNotes: ChainNote[]; nearest: { storeName: string; areaName: string | null } | null; otherAreas: AreaCount[] };
// 홈 맨 위의 유행 디저트. regions는 매장 주소로 나눈 지역(서울, 경기 등)으로, 매장이 많은 지역부터 온다.
export type TrendingRegion = {
  name: string;
  storeCount: number;
  // 상권에 속하지 않은 매장 수
  otherStoreCount: number;
  areas: { slug: string; name: string; storeCount: number }[];
};
export type TrendingMenu = {
  slug: string;
  name: string;
  trendingAt: string;
  storeCount: number;
  regions: TrendingRegion[];
};
export type HomeData = { trending: TrendingMenu[]; newlyTrending: { slug: string; name: string; trendingAt: string }[]; arrivals: { areaSlug: string; areaName: string; entries: { date: string; menuSlug: string; menuName: string; storeCount: number }[] }[]; tracking: { slug: string; name: string }[] };
export type SearchData = { query: string | null; results: { slug: string; name: string; status: MenuStatus }[] };
export type CandidateMatch = { kind: 'MENU' | 'DISCOVERY'; id: number; name: string };
export type UnmatchedSearch = { query: string; count: number; lastSearchedAt: string; candidates: CandidateMatch[] };

export type NoStoreView = {
  areaSlug: string;
  areaName: string;
  menuSlug: string;
  menuName: string;
  views: number;
  visitors: number;
  // 최근 30일 동안 조사를 요청한 방문자 수
  requesters: number;
};

export type NearPromotion = { id: number; name: string; progress: SignalProgress; earliestExpiry: string };

export type AreaCoverage = {
  areaId: number | null;
  areaName: string;
  total: number;
  unchecked: number;
  notFound: number;
  ended: number;
  notPublic: number;
  listed: number;
};

export type RisingUnsurveyed = { id: number; name: string; riseRatio: number | null; fetchedAt: string };

export type BlogRecheckRun = {
  startedAt: string;
  finishedAt: string | null;
  attempted: number;
  verified: number;
  hidden: number;
  revived: number;
  searches: number;
  dailyLimit: number;
  quotaHit: boolean;
  error: string | null;
  running: boolean;
};

export type DashboardData = {
  survey: {
    todo: number;
    unchecked: number;
    overdue: number;
    top: { storeId: string; name: string; lastCheckedAt: string | null; dueAt: string | null }[];
  };
  promotable: { id: number; name: string }[];
  nearPromotion: NearPromotion[];
  risingUnsurveyed: RisingUnsurveyed[];
  discoveries: { pending: number };
  searches: { unmatched: number; withCandidates: number };
  noStoreViews: { recordingSince: string | null; top: NoStoreView[] };
  rechecks?: { count: number; top: DashboardRecheck[] };
  reports?: { pending: number };
  blogRecheck: BlogRecheckRun | null;
};

export type SearchDecisionAction = 'REGISTERED' | 'ALIASED' | 'EVIDENCE' | 'DISMISSED';
export type SearchDecision = {
  query: string;
  action: SearchDecisionAction;
  menuId: number | null;
  menuName: string | null;
  searchesAtDecision: number;
  decidedAt: string;
};

export type ReportItem = {
  id: number;
  seenOn: string | null;
  evidenceUrl: string | null;
  storeLink: string | null;
  purchaseMode: PurchaseMode | null;
  note: string | null;
  createdAt: string;
  // CHANGE 제보의 항목. 다른 종류는 null이다.
  changeField: ChangeField | null;
};
export type ReportGroup = {
  key: string;
  kind: ReportKind;
  menuId: number;
  menuName: string;
  storeId: string | null;
  storeName: string | null;
  areaId: number | null;
  areaName: string | null;
  reporters: number;
  count: number;
  firstAt: string;
  lastAt: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  decidedAt: string | null;
  decisionReason: string | null;
  linkedStoreId: string | null;
  items: ReportItem[];
};
export type AdminReports = { pending: ReportGroup[]; recent: ReportGroup[] };
