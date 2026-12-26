import type { FootprintInterval } from './footprints';
import { z } from 'zod';
import { legalVersions } from './legal';
import { relationIdsSchema, type StockRelations } from './relations';
import { languageSchema, type Language } from './locale';
import type { ReflectionDiscovery, ReflectionPeriod } from './reflections';

export const summarySchema = z.object({
  overview: z.string().min(1).max(1600),
  keyPoints: z.array(z.string().min(1).max(500)).min(1).max(8),
  topics: z.array(z.string().min(1).max(40)).max(8),
});
export type ArticleSummary = z.infer<typeof summarySchema> & {
  shortSource?: true;
  verbatim?: true;
};
export const stockListOptionsSchema = z.object({
  limit: z.number().int().min(1).max(24).default(24),
  sort_by: z.literal('created_at').default('created_at'),
  order: z.enum(['asc', 'desc']).default('desc'),
  detail: z.enum(['compact', 'full']).default('full'),
});
export const stockSearchOptionsSchema = z.object({
  mode: z.enum(['keyword', 'semantic', 'hybrid']).default('keyword'),
  min_score: z.number().min(0).max(1).default(0.35),
});
export const stockTextLimit = 20000;
export const stockTextSchema = z
  .string()
  .refine((text) => text.trim().length > 0, '本文を入力してください。')
  .max(stockTextLimit, '本文は20,000文字以内で入力してください。');
const stockFields = {
  project_id: z.string().min(1).max(100).optional(),
  note: z.string().max(2000).default(''),
  skip_summary: z.boolean().default(false),
};
export const stockInputSchema = z.union([
  z
    .object({
      ...stockFields,
      type: z.literal('url').default('url'),
      supplemental_text: z.string().trim().min(1).max(stockTextLimit).optional(),
      url: z.string().trim().min(1, 'URLを入力してください。').max(4096),
    })
    .strict(),
  z
    .object({
      ...stockFields,
      type: z.literal('text'),
      title: z.string().trim().max(200).default(''),
      text: stockTextSchema,
    })
    .strict()
    .transform((data) => ({ ...data, text: data.skip_summary ? data.text : data.text.trim() })),
]);
export const questionSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, '問い・気づきを入力してください。')
    .max(500, '問い・気づきは500文字以内で入力してください。'),
});
export const userQuestionSchema = questionSchema
  .extend({
    project_id: z.string().trim().min(1, 'プロジェクトを選択してください。').max(100).optional(),
    stock_id: z.string().trim().min(1).max(100).nullable().optional(),
    stock_ids: relationIdsSchema.optional(),
    note: z.string().max(2000, 'メモは2,000文字以内で入力してください。').default(''),
    request_id: z.uuid().optional(),
  })
  .strict()
  .refine((input) => input.stock_id === undefined || input.stock_ids === undefined, {
    message: 'stock_idとstock_idsは同時に指定できません。',
  })
  .refine((input) => input.project_id || input.stock_id || input.stock_ids?.length, {
    message: 'プロジェクトを選択してください。',
    path: ['project_id'],
  });
export type Question = StockRelations & {
  mcp_version?: string;
  id: string;
  stock_id: string | null;
  source: 'ai' | 'user';
  is_reflection?: 0 | 1;
  is_favorite: 0 | 1;
  has_pufu: 0 | 1;
  text: string | null;
  status: 'queued' | 'generating' | 'ready' | 'failed';
  error: string | null;
  model: string | null;
  created_at: string;
  updated_at: string;
  project_id: string;
  project_name: string;
  article_title: string | null;
  article_status: Stock['status'] | null;
  domain: string | null;
};
export type QuestionDetail = Question & {
  note: string;
  reflection_generation?: number;
  discovery_context?: ReflectionDiscovery;
};
export const questionSettingsSchema = z
  .strictObject({
    note: z.string().max(2000, 'メモは2,000文字以内で入力してください。').optional(),
    project_id: z.string().trim().min(1).max(100).optional(),
    stock_ids: relationIdsSchema.optional(),
  })
  .refine(
    (input) =>
      input.note !== undefined || input.project_id !== undefined || input.stock_ids !== undefined,
  );
export const memorySchema = z.object({
  interests: z.array(z.string().min(1).max(300)).max(8),
  knowledge: z
    .array(
      z.object({
        text: z
          .string()
          .min(1)
          .max(500)
          .describe('1つの要点を1〜3文、全体で80〜120文字程度を目安に簡潔にまとめる。'),
        articleIds: z.array(z.string()).min(1).max(20),
      }),
    )
    .max(12),
  questions: z.array(z.string().min(1).max(300)).max(6),
});
export type MemoryData = z.infer<typeof memorySchema>;
export type MemoryUpdateMode = 'incremental' | 'full';
export type MemoryCoverage = {
  ready_count: number;
  reflected_count: number;
  pending_count: number;
  waiting_count: number;
  full_rebuild_reason: string | null;
};
export const profileSchema = z.strictObject({
  language: languageSchema.optional(),
  name: z
    .string()
    .trim()
    .min(1, '名前を入力してください。')
    .max(80, '名前は80文字以内で入力してください。'),
  bio: z.string().trim().max(1000, '自己紹介は1,000文字以内で入力してください。'),
});
export type User = {
  language?: Language;
  id: string;
  name: string;
  bio: string;
  onboarding_completed_at: string | null;
  avatar_url: string | null;
};
export const onboardingSchema = z.strictObject({
  language: languageSchema.optional(),
  name: profileSchema.shape.name,
  terms_accepted: z.literal(true),
  privacy_accepted: z.literal(true),
  terms_version: z.literal(legalVersions.terms),
  privacy_version: z.literal(legalVersions.privacy),
});
export type Project = {
  archived?: boolean;
  id: string;
  name: string;
  description: string;
  show_in_all_lists: boolean;
  include_in_user_memory: boolean;
  auto_generate_questions: boolean;
  footprints_enabled?: boolean;
  footprint_interval?: FootprintInterval;
  reflection_period: ReflectionPeriod;
  count: number;
  ready_count: number;
  created_at: string;
  question_count: number;
  user_question_count: number;
  pufu_count: number;
};
export type Stock = {
  mcp_version?: string;
  has_og_image?: 0 | 1;
  id: string;
  is_favorite: 0 | 1;
  article_id: string;
  project_id: string;
  project_name: string;
  title: string;
  source_type: 'url' | 'text';
  source_url: string;
  domain: string;
  note: string;
  status: 'queued' | 'extracting' | 'summarizing' | 'ready' | 'failed';
  summary: ArticleSummary | null;
  image_previews?: { id: string; filename: string }[];
  error: string | null;
  created_at: string;
  model: string | null;
};
export type MemoryVersion = {
  revision: number;
  saved_at: string;
  article_count: number;
  model: string;
  language: string;
  text: string;
  data: MemoryData;
};
export type MemoryVersionList = {
  versions: Omit<MemoryVersion, 'text' | 'data'>[];
  has_more: boolean;
  next_before: number | null;
};
export type Memory = {
  id: string;
  project_id: string | null;
  text: string;
  data: MemoryData;
  article_count: number;
  revision: number;
  current_revision: number;
  updated_at: string;
  model: string;
  pending: boolean;
  error: string | null;
};
export type TokenInfo = {
  id: string;
  name: string;
  prefix: string;
  project_id: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  last_used_at: string | null;
  created_at: string;
};
export type Config = {
  hasSavedAccounts?: boolean;
  demo: boolean;
  appUrl: string;
  googleConfigured: boolean;
  aiEnabled: boolean;
  aiModel: string | null;
};
