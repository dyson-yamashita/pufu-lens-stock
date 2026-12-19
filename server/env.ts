import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import ipaddr from 'ipaddr.js';
import type { User } from '../shared/domain';
import type { Language } from '../shared/locale';

export type EmbeddingAI = {
  run(model: '@cf/baai/bge-m3', input: { text: string[]; truncate_inputs: true }): Promise<unknown>;
};

export interface Env {
  DB: D1Database;
  CONTENT: R2Bucket;
  MEMORY_HISTORY: R2Bucket;
  ASSETS?: Fetcher;
  PDF_PARSER?: Fetcher;
  OAUTH_KV?: KVNamespace;
  OAUTH_REGISTRATION_RATE_LIMITER?: RateLimit;
  OAUTH_PROVIDER?: OAuthHelpers;
  ARTICLE_WORKFLOW: Workflow<{ jobId: string }>;
  MEMORY_WORKFLOW: Workflow<{ jobId: string }>;
  AI?: {
    run(
      model: string,
      input: {
        messages: { role: string; content: string }[];
        max_tokens: number;
        temperature: number;
        chat_template_kwargs?: { enable_thinking: boolean };
        reasoning_effort?: 'low' | 'high' | 'none';
        response_format?: { type: 'json_schema'; json_schema: unknown };
      },
    ): Promise<unknown>;
  };
  BROWSER?: Fetcher;
  SEARCH_INDEX?: Pick<Vectorize, 'query' | 'upsert' | 'deleteByIds'>;
  APP_URL: string;
  FEATURED_PUBLIC_PROJECT_IDS?: string;
  LOCAL_DEMO_ENABLED?: string;
  LOCAL_DEMO_LAN_ORIGIN?: string;
  INTEGRATION_ENCRYPTION_KEY?: string;
  PUSH_ENABLED?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  AI_MODEL: string;
  AI_MANUAL_MODEL?: string;
  AI_PUFU_MODEL?: string;
  AI_PUFU_PLAN_MODEL?: string;
  AI_PUFU_DAILY_LIMIT?: string;
  AI_MEMORY_DAILY_LIMIT?: string;
  AI_ARTICLE_DAILY_LIMIT?: string;
  AI_QUESTION_DAILY_LIMIT?: string;
  AI_CONCURRENT_JOBS?: string;
  AI_CALL_DAILY_LIMIT?: string;
  AI_CONCURRENT_CALLS?: string;
  AI_SEARCH_DAILY_LIMIT?: string;
  AI_INDEX_DAILY_LIMIT?: string;
}
export type Principal = {
  user: User;
  kind: 'session' | 'token' | 'mcp';
  sessionHash?: string;
  tokenProjectId: string | null;
  tokenProjectIds?: string[] | null;
  mcpAllProjects?: boolean;
};
export type AppEnv = { Bindings: Env; Variables: { principal: Principal } };
export type Job = {
  language?: Language;
  id: string;
  user_id: string;
  kind: 'article' | 'project_memory' | 'user_memory' | 'cleanup' | 'question' | 'pufu';
  purpose?: '' | 'reflection';
  target_id: string;
  revision: number;
  memory_mode?: 'incremental' | 'full';
  status: string;
};
export type JobStateGuard = { status?: string; attempts?: number; updatedAt?: string };
export const isDemo = (env: Env) =>
  env.LOCAL_DEMO_ENABLED === 'true' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(new URL(env.APP_URL).hostname);
export function isDemoOrigin(env: Env, origin: string): boolean {
  if (!isDemo(env)) return false;
  let target: URL;
  try {
    target = new URL(origin);
  } catch {
    return false;
  }
  const app = new URL(env.APP_URL);
  if (target.origin !== origin || target.protocol !== app.protocol || target.port !== app.port)
    return false;
  if (['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) return true;
  return (
    env.LOCAL_DEMO_LAN_ORIGIN === target.origin &&
    ipaddr.isValid(target.hostname) &&
    ipaddr.parse(target.hostname).range() === 'private'
  );
}
