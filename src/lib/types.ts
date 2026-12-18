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
