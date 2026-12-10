import { expect, it } from 'vitest';
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import { pdfWorker, stockWorker } from '../cloudflare.config';

it('Viteは本体の.dev.varsをPDF専用Workerへ渡さない', async () => {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'pdf-worker-config-'));
  const main = stockWorker('development', {});
  try {
    await Promise.all([
      writeFile(join(root, 'package.json'), '{"type":"module"}'),
      writeFile(
        join(root, 'cloudflare.config.ts'),
        `export default ${JSON.stringify({
          worker: {
            name: main.name,
            entrypoint: 'main.js',
            compatibilityDate: main.compatibilityDate,
            env: {
              PDF_PARSER: main.env.PDF_PARSER,
              GOOGLE_CLIENT_SECRET: main.env.GOOGLE_CLIENT_SECRET,
              INTEGRATION_ENCRYPTION_KEY: main.env.INTEGRATION_ENCRYPTION_KEY,
            },
          },
        })}`,
      ),
      writeFile(
        join(root, '.dev.vars'),
        'GOOGLE_CLIENT_SECRET=sentinel-google\nINTEGRATION_ENCRYPTION_KEY=sentinel-encryption\n',
      ),
      writeFile(
        join(root, 'main.js'),
        `export default { async fetch(_, env) {
          const parser = await env.PDF_PARSER.fetch('https://pdf.internal');
          return Response.json({
            app: env.GOOGLE_CLIENT_SECRET === 'sentinel-google'
              && env.INTEGRATION_ENCRYPTION_KEY === 'sentinel-encryption',
            parser: await parser.json(),
          });
        } };`,
      ),
      writeFile(
        join(root, 'pdf.js'),
        'export default { fetch(_, env) { return Response.json(Object.keys(env)); } };',
      ),
    ]);
    const server = await createServer({
      root,
      configFile: false,
      logLevel: 'silent',
      server: { host: '127.0.0.1', port: 0 },
      plugins: [
        cloudflare({
          auxiliaryWorkers: [{ config: { ...pdfWorker, entrypoint: 'pdf.js' } }],
          types: { generate: false },
          persistState: false,
          inspectorPort: false,
          remoteBindings: false,
        }),
      ],
    });
    try {
      await server.listen();
      const response = await fetch(server.resolvedUrls!.local[0]);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ app: true, parser: [] });
    } finally {
      await server.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
