import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { cloudflare } from '@cloudflare/vite-plugin';
import prefixSelector from 'postcss-prefix-selector';
import { pufuViewerPlugin } from './scripts/pufu-viewer-plugin';
import { pdfCmapsPlugin } from './scripts/pdf-cmaps-plugin';
import { licenseFile, noticesPlugin } from './scripts/notices-plugin';
import { legalPagesPlugin } from './scripts/legal-pages-plugin';
import { socialImagePath } from './scripts/social-image';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { pdfWorker, stockWorker, trialWorker } from './cloudflare.config';

export default defineConfig(({ command, mode, isPreview }) => ({
  environments: { client: { build: { license: { fileName: licenseFile } } } },
  define: {
    'import.meta.env.PUFU_TRIAL_METRICS': JSON.stringify(
      String(mode === 'e2e' || (mode === 'prod' && process.env.TRIAL_METRICS_ENABLED === 'true')),
    ),
    __PUFU_SOCIAL_IMAGE_PATH__: JSON.stringify(socialImagePath),
    'import.meta.env.PUFU_VITE_DEV_SERVER': JSON.stringify(String(command === 'serve')),
  },
  // E2E preview reads an isolated copy of the build without host variables.
  envDir: mode === 'e2e' || mode === 'prod' ? false : undefined,
  plugins: [
    react(),
    noticesPlugin(),
    pufuViewerPlugin(),
    pdfCmapsPlugin(),
    legalPagesPlugin(),
    cloudflare({
      auxiliaryWorkers: [
        { config: pdfWorker },
        ...(mode === 'prod' ? [{ config: trialWorker(process.env) }] : []),
      ],
      // The application maintains its Env interface and pins Workers runtime types.
      types: { generate: false },
      remoteBindings: mode !== 'e2e',
      persistState: mode === 'e2e' ? { path: '.cloudflare/state' } : undefined,
      config: (config) => {
        if (command !== 'serve' || isPreview || mode === 'prod' || mode === 'e2e') return config;
        const modeFile = `.dev.vars.${mode}`;
        const path = existsSync(modeFile) ? modeFile : '.dev.vars';
        const vars = existsSync(path) ? parseEnv(readFileSync(path, 'utf8')) : {};
        return { ...config, worker: stockWorker(mode, process.env, vars) };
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
  server: { port: 5173, strictPort: true },
}));
