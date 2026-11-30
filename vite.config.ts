import { defineConfig, normalizePath } from 'vite';
import react from '@vitejs/plugin-react';
import { cloudflare } from '@cloudflare/vite-plugin';
import prefixSelector from 'postcss-prefix-selector';
import { pufuViewerPlugin } from './scripts/pufu-viewer-plugin';
import { pdfCmapsPlugin } from './scripts/pdf-cmaps-plugin';
import { legalPagesPlugin } from './scripts/legal-pages-plugin';
import { socialImagePath } from './scripts/social-image';
import { existsSync, readFileSync } from 'node:fs';
import { realpath } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import {
  productionAppUrl,
  productionResourceIds,
  searchIndexName,
} from './scripts/production-config';

function isMutatorPath(path: string): boolean {
  return normalizePath(path).toLowerCase().split('/').includes('.mutator');
}

export default defineConfig(({ command }) => ({
  define: {
    __PUFU_SOCIAL_IMAGE_PATH__: JSON.stringify(socialImagePath),
    'import.meta.env.PUFU_VITE_DEV_SERVER': JSON.stringify(String(command === 'serve')),
  },
  plugins: [
    {
      name: 'protect-mutator-html',
      apply: 'serve',
      transformIndexHtml: {
        order: 'pre',
        async handler(_html, { filename, path, server }) {
          // Cloudflare passes an absolute file path, while Vite normally passes a request path.
          const root = server?.config.root.replace(/\/$/, '');
          const fromDisk = root !== undefined && normalizePath(path).startsWith(`${root}/`);
          if (
            isMutatorPath(fromDisk ? path : filename) ||
            (fromDisk && isMutatorPath(await realpath(path)))
          ) {
            throw new Error('Mutator HTML reports are local files.');
          }
        },
      },
    },
    react(),
    pufuViewerPlugin(),
    pdfCmapsPlugin(),
    legalPagesPlugin(),
    cloudflare({
      auxiliaryWorkers: [{ configPath: 'wrangler.pdf.jsonc' }],
      config: (config) => {
        const envFile = process.env.CLOUDFLARE_ENV
          ? `.dev.vars.${process.env.CLOUDFLARE_ENV}`
          : '.dev.vars';
        const path = existsSync(envFile) ? envFile : '.dev.vars';
        const vars =
          command === 'serve' && existsSync(path) ? parseEnv(readFileSync(path, 'utf8')) : {};
        const indexName = searchIndexName(
          process.env.VECTORIZE_INDEX_NAME ?? vars.VECTORIZE_INDEX_NAME,
        );
        if (indexName) {
          config.vectorize ??= [];
          config.vectorize.push({
            binding: 'SEARCH_INDEX',
            index_name: indexName,
            ...(command === 'serve' ? { remote: true } : {}),
          });
        }
        if (command === 'build' && process.env.CLOUDFLARE_ENV === 'production') {
          const appUrl = productionAppUrl(process.env.APP_URL);
          const { databaseId, oauthKvId } = productionResourceIds(process.env);
          config.vars = { ...config.vars, APP_URL: appUrl };
          // Keep variables that are managed in the Cloudflare dashboard.
          config.keep_vars = true;
          // Returned arrays are concatenated by the plugin; update existing bindings in place.
          for (const database of config.d1_databases ?? []) {
            if (database.binding === 'DB') database.database_id = databaseId;
          }
          for (const namespace of config.kv_namespaces ?? []) {
            if (namespace.binding === 'OAUTH_KV') namespace.id = oauthKvId;
          }
          return;
        }
        if (command !== 'serve' || config.ai) return;
        if ((process.env.WORKERS_AI_ENABLED ?? vars.WORKERS_AI_ENABLED) === 'true')
          return { ai: { binding: 'AI', remote: true } };
      },
    }),
  ],
  resolve: { dedupe: ['react', 'react-dom'] },
  css: {
    postcss: {
      plugins: [
        prefixSelector({
          prefix: '.pufu-editor-root',
          includeFiles: [/node_modules\/@goto-lab\/pufu-editor\/dist\/index\.css$/],
          transform: (prefix, selector, prefixed) =>
            ['html', 'body', ':root', ':host'].includes(selector) ? prefix : prefixed,
        }),
      ],
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    fs: { deny: ['**/.mutator/**'] },
  },
}));
