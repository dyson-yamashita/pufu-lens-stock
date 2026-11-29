import type { PufuRelations, StockRelations } from './relations';
import type { ArticleSummary } from './domain';
import type { PufuScore } from './pufu';
import type { StockImage } from './stock-images';

export const publicListPageSize = 12;
export const publicListPageLimit = 5000;

export type PublicProjectSort = 'newest' | 'oldest';

export function normalizePublicProjectSort(value: string | null | undefined): PublicProjectSort {
  return value === 'oldest' ? 'oldest' : 'newest';
}

export type PublicViewTotals = Record<'project' | 'stocks' | 'questions' | 'pufus', number>;

export type PublicViewRankingItem = {
  kind: Exclude<keyof PublicViewTotals, 'project'>;
  id: string;
  title: string | null;
  views: number;
};
export type PublicViewStats = {
  totals: PublicViewTotals;
  top: PublicViewRankingItem[];
  months?: { first: string; current: string };
};

export type Publication = {
  is_public: boolean;
  search_indexable: boolean;
  public_id: string | null;
  public_description: string;
  published_at: string | null;
  view_stats: PublicViewStats | null;
};
export type PublicProject = {
  public_id: string;
  name: string;
  public_description: string;
  published_at: string;
  stock_count: number;
  question_count: number;
  pufu_count: number;
  view_count: number;
};
export type PublicProjectDetail = PublicProject & { search_indexable: number };
export type PublicStock = {
  og_image_url?: string | null;
  images?: (StockImage & { url: string })[];
  id: string;
  title: string;
  source_url: string | null;
  domain: string;
  created_at: string;
  summary: ArticleSummary | null;
  view_count: number;
};
export type PublicQuestion = StockRelations & {
  id: string;
  text: string;
  source: 'ai' | 'user';
  stock_id: string | null;
  article_title: string | null;
  created_at: string;
  pufu_count: number;
  view_count: number;
};
export type PublicPufuSummary = {
  title?: string | null;
  latest_gaining_goal?: string | null;
  id: string;
  task: string;
  current_phase: number;
  updated_at: string;
  view_count: number;
};
export type PublicPufu = PufuRelations &
  PublicPufuSummary & {
    question_id: string;
    question_text: string;
    phase: number;
    score: PufuScore;
  };
export type PublicList<T> = { items: T[]; total: number; page: number; has_more: boolean };

export type PublicStockDetail = {
  stock: PublicStock;
  questions: PublicQuestion[];
  total: number;
  page: number;
  has_more: boolean;
};
