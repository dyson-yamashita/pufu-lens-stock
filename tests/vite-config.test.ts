import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createServer,
  isFileLoadingAllowed,
  normalizePath,
  resolveConfig,
  type ViteDevServer,
} from 'vite';
import { expect, it } from 'vitest';

it('開発サーバーはmutatorのレポートとキャッシュの配信を拒否する', async () => {
  const config = await resolveConfig(
    { configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)) },
    'serve',
  );

  const canLoad = (path: string) =>
    isFileLoadingAllowed(config, normalizePath(resolve(config.root, path)));
  expect(canLoad('.mutator/report/mutation.json')).toBe(false);
  expect(canLoad('.mutator/snapshot.json')).toBe(false);
  expect(canLoad('.dev.vars')).toBe(false);
  expect(canLoad('src/main.tsx')).toBe(true);

  const htmlGuard = config.plugins.find((plugin) => plugin.name === 'protect-mutator-html');
  expect(htmlGuard).toBeDefined();
  const directory = await mkdtemp(resolve(tmpdir(), 'pufu-mutator-html-'));
  const root = resolve(directory, 'checkout#local');
  let server: ViteDevServer | undefined;
  try {
    const html = '<main>HTML fixture</main>';
    const report = resolve(root, '.mutator', 'report');
    const alias = resolve(root, 'report-alias');
    const page = resolve(root, 'index.html');
    await mkdir(report, { recursive: true });
    await writeFile(resolve(report, 'index.html'), html);
    await writeFile(page, html);
    await symlink(report, alias, 'junction');
    server = await createServer({
      configFile: false,
      root,
      logLevel: 'silent',
      plugins: [htmlGuard],
      server: { middlewareMode: true, watch: null, ws: false },
      optimizeDeps: { noDiscovery: true, include: [] },
    });
    for (const folder of [report, alias]) {
      await expect(server.transformIndexHtml(resolve(folder, 'index.html'), html)).rejects.toThrow(
        'Mutator HTML reports are local files.',
      );
    }
    await expect(server.transformIndexHtml('/index.html', html)).resolves.toContain(html);
    await expect(server.transformIndexHtml(page, html)).resolves.toContain(html);
  } finally {
    await server?.close();
    await rm(directory, { recursive: true, force: true });
  }
});
