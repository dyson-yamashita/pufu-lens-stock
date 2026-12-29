import { trialMetricsPath } from './shared/trial-metrics.ts';
import {
  bindings,
  defineConfig,
  defineWorker,
  exports as workerExports,
  triggers,
} from 'cf/config';
import {
  localDatabaseId,
  productionAppUrl,
  productionResourceIds,
  searchIndexName,
} from './scripts/production-config.ts';

const stockWorkerName = 'pufu-lens-stock';
const compatibilityDate = '2026-07-30';
const compatibilityFlags = ['nodejs_compat', 'global_fetch_strictly_public'];
const observability = {
  enabled: true,
  redactQueryString: true,
  logs: { enabled: true, invocationLogs: true, headSamplingRate: 1 },
  traces: { enabled: true, headSamplingRate: 1 },
  issues: { enabled: true },
};

export const pdfWorker = defineWorker({
  name: 'pufu-lens-pdf-parser',
  entrypoint: 'server/features/stocks/pdf/pdf-worker.ts',
  compatibilityDate,
  compatibilityFlags: [...compatibilityFlags, 'enable_request_signal'],
  observability,
  workersDev: false,
  previewUrls: false,
  // The app's local and deployed secrets must never be inherited by the parser.
  env: {},
  unsafe: { metadata: { keep_bindings: [] } },
  // The platform limits each isolate to 128 MB.
  limits: { cpuMs: 5000 },
});

const localSecrets = {
  GOOGLE_CLIENT_ID: bindings.secret(),
  GOOGLE_CLIENT_SECRET: bindings.secret(),
  INTEGRATION_ENCRYPTION_KEY: bindings.secret(),
  PUSH_ENABLED: bindings.secret(),
  VAPID_PUBLIC_KEY: bindings.secret(),
  VAPID_PRIVATE_KEY: bindings.secret(),
  VAPID_SUBJECT: bindings.secret(),
};

const localVars = {
  APP_URL: 'http://localhost:5173',
  LOCAL_DEMO_ENABLED: 'false',
  FEATURED_PUBLIC_PROJECT_IDS: '',
  LOCAL_DEMO_LAN_ORIGIN: '',
  AI_MODEL: '@cf/google/gemma-4-26b-a4b-it',
  AI_MANUAL_MODEL: '@cf/cloudflare/clef',
  AI_PUFU_MODEL: '@cf/deepseek-ai/deepseek-v4.1-flash-1017',
  AI_PUFU_PLAN_MODEL: '@cf/deepseek-ai/deepseek-v4.1-flash-1017',
};

const localLimitVars = [
  'AI_PUFU_DAILY_LIMIT',
  'AI_MEMORY_DAILY_LIMIT',
  'AI_ARTICLE_DAILY_LIMIT',
  'AI_QUESTION_DAILY_LIMIT',
  'AI_CONCURRENT_JOBS',
  'AI_CALL_DAILY_LIMIT',
  'AI_CONCURRENT_CALLS',
  'AI_SEARCH_DAILY_LIMIT',
  'AI_INDEX_DAILY_LIMIT',
];

export function stockWorker(
  mode: string | undefined,
  env: NodeJS.ProcessEnv,
  devVars?: NodeJS.ProcessEnv,
) {
  const production = mode === 'prod';
  const { databaseId, oauthKvId } = production
    ? productionResourceIds(env)
    : { databaseId: localDatabaseId, oauthKvId: '00000000000000000000000000000000' };
  const indexName = searchIndexName(
    production
      ? env.VECTORIZE_INDEX_NAME
      : devVars && (env.VECTORIZE_INDEX_NAME ?? devVars.VECTORIZE_INDEX_NAME),
  );
  const variables = production
    ? {
        APP_URL: productionAppUrl(env.APP_URL),
        LOCAL_DEMO_ENABLED: 'false',
        AI_MODEL: localVars.AI_MODEL,
        AI_MANUAL_MODEL: localVars.AI_MANUAL_MODEL,
        AI_PUFU_MODEL: localVars.AI_PUFU_MODEL,
        AI_PUFU_PLAN_MODEL: localVars.AI_PUFU_PLAN_MODEL,
      }
    : {
        ...localVars,
        ...Object.fromEntries(
          [...Object.keys(localVars), ...localLimitVars].flatMap((name) => {
            const value = devVars?.[name];
            return value === undefined ? [] : [[name, value]];
          }),
        ),
      };
  return defineWorker({
    name: stockWorkerName,
    entrypoint: 'server/index.ts',
    compatibilityDate,
    compatibilityFlags,
    observability,
    workersDev: false,
    previewUrls: false,
    ...(production && {
      domains: [new URL(variables.APP_URL).hostname],
      triggers: ['* * * * *', '5 15 * * *'].map((schedule) => triggers.scheduled({ schedule })),
      // Preserve dashboard variables and existing secrets without requiring optional secrets.
      unsafe: { metadata: { keep_bindings: ['plain_text', 'json', 'secret_text', 'secret_key'] } },
    }),
    assets: {
      runWorkerFirst: [
        // Document paths match shared/public-document-routes.ts so secure headers apply.
        '/',
        '/en',
        '/en/*',
        '/faq',
        '/faq/',
        '/manual',
        '/manual/',
        '/public/projects',
        '/public/projects/',
        '/privacy',
        '/privacy/',
        '/terms',
        '/terms/',
        '/llms.txt',
        '/p/*',
        '/robots.txt',
        '/sitemap.xml',
        '/sitemaps/*',
        '/api/*',
        '/mcp',
        '/oauth/*',
        '/.well-known/*',
      ],
    },
    exports: {
      ArticleWorkflow: workerExports.workflow({ name: 'stock-article' }),
      MemoryWorkflow: workerExports.workflow({ name: 'stock-memory' }),
    },
    env: {
      ...Object.fromEntries(
        Object.entries(variables).map(([name, value]) => [name, bindings.text(value)]),
      ),
      ...(!production && localSecrets),
      ASSETS: bindings.assets(),
      DB: bindings.d1({ id: databaseId }),
      OAUTH_KV: bindings.kv({ id: oauthKvId }),
      CONTENT: bindings.r2({ name: 'pufu-lens-stock-content' }),
      MEMORY_HISTORY: bindings.r2({ name: 'pufu-lens-memory-history' }),
      PDF_PARSER: bindings.worker({ worker: pdfWorker.name }),
      OAUTH_REGISTRATION_RATE_LIMITER: bindings.rateLimit({
        namespace: '1001',
        simple: { limit: 10, period: 60 },
      }),
      ARTICLE_WORKFLOW: bindings.workflow({
        name: 'stock-article',
        worker: stockWorkerName,
        exportName: 'ArticleWorkflow',
      }),
      MEMORY_WORKFLOW: bindings.workflow({
        name: 'stock-memory',
        worker: stockWorkerName,
        exportName: 'MemoryWorkflow',
      }),
      ...(indexName && {
        SEARCH_INDEX: bindings.vectorize({ name: indexName, dev: { remote: !production } }),
      }),
      ...(production
        ? { AI: bindings.ai(), BROWSER: bindings.browser() }
        : devVars && (env.WORKERS_AI_ENABLED ?? devVars.WORKERS_AI_ENABLED) === 'true'
          ? { AI: bindings.ai({ dev: { remote: true } }) }
          : {}),
    },
  });
}

export default defineConfig(({ mode }) => ({ worker: stockWorker(mode, process.env) }));

// A route in front of the app's Custom Domain. Never proxy to the instrumented app.
export function trialWorker(env: NodeJS.ProcessEnv) {
  const origin = productionAppUrl(env.APP_URL);
  return defineWorker({
    name: 'pufu-lens-trial-metrics',
    entrypoint: 'server/trial-metrics.ts',
    compatibilityDate,
    workersDev: false,
    previewUrls: false,
    unsafe: { metadata: { keep_bindings: [] } },
    observability: {
      enabled: false,
      redactQueryString: true,
      logs: { enabled: false, invocationLogs: false, persist: false },
      traces: { enabled: false, persist: false },
      issues: { enabled: false },
    },
    triggers: [
      triggers.fetch({ pattern: origin + trialMetricsPath + '*' }),
      triggers.scheduled({ schedule: '10 15 * * *' }),
    ],
    env: {
      APP_URL: bindings.text(origin),
      ENABLED: bindings.text(String(env.TRIAL_METRICS_ENABLED === 'true')),
      DB: bindings.d1({ id: productionResourceIds(env).databaseId }),
      LIMITER: bindings.rateLimit({ namespace: '1002', simple: { limit: 60, period: 60 } }),
    },
  });
}
