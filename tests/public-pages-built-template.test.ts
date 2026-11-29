import { afterAll, beforeAll, expect, it } from 'vitest';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, type Rollup } from 'vite';
import { parseHTML } from 'linkedom';
import { legalPagesPlugin } from '../scripts/legal-pages-plugin';
import worker from '../server/index';
import { testApp } from './helpers';
import { socialImagePath } from '../scripts/social-image';

let root: string;
const builtDocuments = new Map<string, string>();
let app: Awaited<ReturnType<typeof testApp>>;
let key: string;

beforeAll(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'pufu-public-built-')));
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  await writeFile(join(root, 'index.html'), html.replace('/src/main.tsx', '/entry.js'));
  await writeFile(join(root, 'entry.js'), "import './style.css'; console.log('app');");
  await writeFile(join(root, 'style.css'), 'body { color: black; }');
  const result = (await build({
    configFile: false,
    root,
    plugins: [legalPagesPlugin()],
    logLevel: 'silent',
    build: { write: false },
  })) as Rollup.RollupOutput;
  for (const output of result.output) {
    if (output.type === 'asset' && output.fileName.endsWith('index.html')) {
      builtDocuments.set(
        `/${output.fileName.slice(0, -'index.html'.length)}`,
        String(output.source),
      );
    }
  }
  const builtHome = builtDocuments.get('/');
  expect(builtHome).toContain('<!--public-root-start-->');
  expect(builtHome).toContain('link');
  expect(builtHome).toMatch(/rel=["']?canonical["']?/i);
  expect(builtHome).toMatch(/hreflang=/i);

  app = await testApp();
  app.env.ASSETS = {
    fetch: async (request: Request) => {
      const path = new URL(request.url).pathname;
      if (path === '/index.html') return Response.redirect(`${app.env.APP_URL}/`, 307);
      const html = builtDocuments.get(path);
      return html
        ? new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
        : new Response(null, { status: 404 });
    },
  } as unknown as Fetcher;
  const published = await app.request('/api/v1/projects/alice-project/publication', {
    method: 'PATCH',
    body: {
      is_public: true,
      search_indexable: true,
      public_description: '公開紹介',
    },
  });
  key = ((await published.json()) as { publication: { public_id: string } }).publication.public_id;
  await app.env.DB.prepare(
    "INSERT INTO questions (id,project_id,source,text,status) VALUES ('q','alice-project','user','実践の問い？','ready')",
  ).run();
}, 120_000);

afterAll(async () => {
  await app?.dispose();
  if (root) await rm(root, { recursive: true, force: true });
});

it.each([
  ['ja', '/public/projects'],
  ['en', '/en/public/projects'],
])('ビルド済みの%s公開プロジェクト一覧を直接開ける', async (language, path) => {
  for (const slug of [path, `${path}/`]) {
    const url = `${app.env.APP_URL}${slug}`;
    const response = await worker.fetch(new Request(url), app.env, app.ctx);
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('Content-Security-Policy')).toContain("script-src 'self'");
    const { document } = parseHTML(await response.text());
    expect(document.documentElement.lang).toBe(language);
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
    expect(canonical && new URL(canonical).pathname).toBe(path);
    expect(document.querySelectorAll('link[hreflang]')).toHaveLength(3);
    expect(document.querySelector('script[type="module"]')).not.toBeNull();
    const head = await worker.fetch(new Request(url, { method: 'HEAD' }), app.env, app.ctx);
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');
  }
});

it('ビルド済みホームHTMLをテンプレートにしても公開ページが200で固有canonical・descriptionになる', async () => {
  const canonical = `${app.env.APP_URL}/p/${key}/questions/q`;
  const response = await worker.fetch(new Request(canonical), app.env, app.ctx);
  expect(response.status).toBe(200);
  const html = await response.text();
  expect(html).toContain('実践の問い？');
  expect(html).not.toContain('記事をプロジェクトにストック');
  const { document } = parseHTML(html);
  const canonicals = [...document.querySelectorAll('link[rel="canonical"]')];
  expect(canonicals).toHaveLength(1);
  expect(canonicals[0]?.getAttribute('href')).toBe(canonical);
  expect(document.querySelectorAll('link[hreflang]')).toHaveLength(0);
  expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
    '実践の問い？',
  );
  expect(html).not.toContain('SoftwareApplication');
  for (const [property, content] of Object.entries({
    'og:type': 'article',
    'og:title': '実践の問い？ | Alice project | Pufu Lens',
    'og:description': '実践の問い？',
    'og:url': canonical,
    'og:image': `${app.env.APP_URL}${socialImagePath}`,
  })) {
    const tags = document.querySelectorAll(`meta[property="${property}"]`);
    expect(tags).toHaveLength(1);
    expect(tags[0]!.getAttribute('content')).toBe(content);
  }
  expect(
    document.querySelectorAll('meta[property="og:locale"], meta[name^="twitter:"]'),
  ).toHaveLength(0);
});
