import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { build, type Rollup } from 'vite';
import { parseHTML } from 'linkedom';
import { translateUi } from '../src/i18n/i18n';
import { legalPagesPlugin } from '../scripts/legal-pages-plugin';

let root: string;
let assets: Map<string, string>;
let logoVersion: string;

beforeAll(async () => {
  vi.stubEnv('APP_URL', 'https://ogp.example.test');
  const logo = await readFile(new URL('../public/pufu-lens-logo.jpg', import.meta.url));
  logoVersion = createHash('sha256').update(logo).digest('hex').slice(0, 16);
  root = await realpath(await mkdtemp(join(tmpdir(), 'pufu-legal-build-')));
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  await writeFile(join(root, 'index.html'), html.replace('/src/main.tsx', '/entry.js'));
  await writeFile(join(root, 'entry.js'), "import './style.css'; console.log('app');");
  await writeFile(join(root, 'style.css'), 'body { color: black; }');
  const result = (await build({
    configFile: false,
    root,
    plugins: [
      legalPagesPlugin(),
      {
        name: 'legal-page-script-fixtures',
        transformIndexHtml: {
          order: 'post',
          handler: (html) =>
            html.replace(
              '</head>',
              `<script type='module' data-test="single-quoted">console.log('module');</script>
              <SCRIPT TYPE=module data-test="unquoted">console.log('module');</SCRIPT>
              <script type="MODULE" data-test="uppercase">console.log('module');</script>
              <script data-note='type="module"' data-test="classic">console.log('classic');</script>
              <script type="application/ld+json" data-test="data">{"name":"Pufu Lens"}</script>
              </head>`,
            ),
        },
      },
    ],
    logLevel: 'silent',
    build: { write: false },
  })) as Rollup.RollupOutput;
  assets = new Map(
    result.output
      .filter((output) => output.type === 'asset')
      .map((output) => [output.fileName, String(output.source)]),
  );
});

it('HTMLの表記にかかわらずmodule scriptを除去し、通常のスクリプトとデータは維持する', () => {
  for (const page of ['privacy', 'terms']) {
    const { document } = parseHTML(assets.get(`${page}/index.html`)!);
    for (const name of ['single-quoted', 'unquoted', 'uppercase']) {
      expect(document.querySelector(`script[data-test="${name}"]`)).toBeNull();
    }
    expect(document.querySelector('script[data-test="classic"]')?.textContent).toContain(
      "console.log('classic')",
    );
    expect(document.querySelector('script[data-test="data"]')?.textContent).toBe(
      '{"name":"Pufu Lens"}',
    );
  }
});

afterAll(async () => {
  vi.unstubAllEnvs();
  if (root) await rm(root, { recursive: true, force: true });
});

it.each([
  ['privacy', 'プライバシーポリシー', 'google-user-data'],
  ['terms', '利用規約', 'application'],
])('%s を本文・節リンク・スタイル付きの静的HTMLとしてビルドする', (page, title, section) => {
  const html = assets.get(`${page}/index.html`);
  expect(html).toBeDefined();
  const { document } = parseHTML(html!);
  expect(document.documentElement.lang).toBe('ja');
  expect(document.title).toBe(`${title} | Pufu Lens`);
  expect(document.querySelector('main h1')?.textContent).toBe(title);
  expect(document.querySelector(`#${section} h2`)).not.toBeNull();
  expect(document.querySelector('#retention, #termination')).not.toBeNull();
  expect(document.querySelector('#contact a')?.getAttribute('href')).toBe('/faq#faq-contact');
  expect(document.querySelectorAll('main section').length).toBeGreaterThanOrEqual(10);
  for (const href of ['/', '/privacy', '/terms', '#legal-start']) {
    expect(document.querySelector(`a[href="${href}"]`)).not.toBeNull();
  }
  expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toContain(
    `/${page}`,
  );
  expect(document.querySelector('link[hreflang="x-default"]')).not.toBeNull();
  expect(document.querySelector('script[type="application/ld+json"]')).not.toBeNull();
  const stylesheet = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .map((link) => link.getAttribute('href'))
    .find((href) => href?.startsWith('/assets/'));
  expect(assets.has(stylesheet!.slice(1))).toBe(true);
  expect(document.querySelector('script[src="/theme.js"]')).not.toBeNull();
  expect(document.querySelector('script[type="module"]')).toBeNull();
});

it('トップと英語トップにクロール可能な本文・hreflang・JSON-LDを残し、アプリも起動できる', () => {
  for (const [file, lang, path] of [
    ['index.html', 'ja', '/'],
    ['en/index.html', 'en', '/en'],
  ] as const) {
    const html = assets.get(file)!;
    expect(html).toContain('<!--public-root-start-->');
    expect(html).toContain('<!--public-root-end-->');
    const { document } = parseHTML(html);
    expect(document.documentElement.lang).toBe(lang);
    expect(document.querySelector('#root h1')?.textContent).toBe(
      translateUi(lang, 'home.headline'),
    );
    expect(document.querySelectorAll('#what-you-can-do .home-entry')).toHaveLength(3);
    const description = translateUi(lang, 'site.description');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      description,
    );
    const jsonLd = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .map((node) => JSON.parse(node.textContent!))
      .find((data) => data['@graph']);
    expect(
      jsonLd['@graph'].find((item: { '@type': string }) => item['@type'] === 'SoftwareApplication')
        .description,
    ).toBe(description);
    expect(document.querySelector('#root p')?.textContent?.length).toBeGreaterThan(20);
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toContain(path);
    expect(document.querySelector('link[hreflang="en"]')).not.toBeNull();
    expect(
      [...document.querySelectorAll('script[type="application/ld+json"]')]
        .map((node) => node.textContent)
        .join('\n'),
    ).toContain('SoftwareApplication');
    expect(document.querySelector('script[type="module"]')).not.toBeNull();
  }
});

it.each([
  ['index.html', '/', 'ja_JP', 'en_US', 'Pufu Lens — 気づきを残し、AIと育て、次の一歩へ。'],
  [
    'en/index.html',
    '/en',
    'en_US',
    'ja_JP',
    'Pufu Lens — Save insights. Grow them with AI. Take your next step.',
  ],
])('%s の初期HTMLに言語別のOGPとXカードを含める', (file, path, locale, alternate, title) => {
  const { document } = parseHTML(assets.get(file)!);
  const description = document.querySelector('meta[name="description"]')!.getAttribute('content');
  const image = `https://ogp.example.test/pufu-lens-logo.jpg?v=${logoVersion}`;
  for (const [property, content] of Object.entries({
    'og:type': 'website',
    'og:site_name': 'Pufu Lens',
    'og:title': title,
    'og:description': description,
    'og:url': `https://ogp.example.test${path}`,
    'og:image': image,
    'og:image:type': 'image/jpeg',
    'og:image:width': '1254',
    'og:image:height': '1254',
    'og:image:alt': 'Pufu Lens',
    'og:locale': locale,
    'og:locale:alternate': alternate,
  })) {
    const tags = document.querySelectorAll(`meta[property="${property}"]`);
    expect(tags).toHaveLength(1);
    expect(tags[0]!.getAttribute('content')).toBe(content);
  }
  for (const [name, content] of Object.entries({
    'twitter:card': 'summary',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
    'twitter:image:alt': 'Pufu Lens',
  })) {
    expect(document.querySelector(`meta[name="${name}"]`)?.getAttribute('content')).toBe(content);
  }
});

it('トップページの共有メタ情報をマニュアルや規約ページへ流用しない', () => {
  for (const file of [
    'faq/index.html',
    'en/faq/index.html',
    'manual/index.html',
    'en/manual/index.html',
    'privacy/index.html',
    'en/privacy/index.html',
    'terms/index.html',
    'en/terms/index.html',
  ]) {
    const { document } = parseHTML(assets.get(file)!);
    expect(document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"]')).toHaveLength(
      0,
    );
  }
});

it.each([
  ['faq/index.html', 'ja', '/faq'],
  ['en/faq/index.html', 'en', '/en/faq'],
] as const)(
  '%s に全FAQを静的出力し、検索用JavaScriptと本文に一致する構造化データを含める',
  (file, language, path) => {
    const { document } = parseHTML(assets.get(file)!);
    expect(document.documentElement.lang).toBe(language);
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `https://ogp.example.test${path}`,
    );
    expect(document.querySelectorAll('.faq-item')).toHaveLength(28);
    expect(document.querySelectorAll('main section')).toHaveLength(6);
    expect(document.querySelector('script[type="module"]')).not.toBeNull();
    expect(document.querySelector('link[hreflang="en"]')?.getAttribute('href')).toBe(
      'https://ogp.example.test/en/faq',
    );
    const data = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .map((node) => JSON.parse(node.textContent!))
      .find((value) => value['@type'] === 'FAQPage');
    expect(data.mainEntity).toHaveLength(28);
    expect(data.mainEntity[0].name).toBe(
      document.querySelector('.faq-item summary span:last-child')?.textContent,
    );
    const prefix = language === 'en' ? '/en' : '';
    expect(document.querySelector(`#faq-policies a[href="${prefix}/privacy"]`)).not.toBeNull();
    expect(document.querySelector('#faq-contact a')?.getAttribute('href')).toBe(
      'mailto:pufu-lens@haluworks.com',
    );
    const { document: home } = parseHTML(
      assets.get(language === 'en' ? 'en/index.html' : 'index.html')!,
    );
    expect(
      home.querySelector(`.public-header a[href="${prefix}/manual"] + a`)?.getAttribute('href'),
    ).toBe(path);
    expect(
      home.querySelector(`main > .legal-links a[href="${path}"] + a`)?.getAttribute('href'),
    ).toBe(`${prefix || '/'}#announcements`);
  },
);

it('マニュアルの日英HTMLに本文・HowTo/FAQとログイン済み案内用のmoduleを含める', () => {
  for (const [file, lang, title] of [
    ['manual/index.html', 'ja', 'ユーザーマニュアル'],
    ['en/manual/index.html', 'en', 'User manual'],
  ] as const) {
    const { document } = parseHTML(assets.get(file)!);
    expect(document.documentElement.lang).toBe(lang);
    expect(document.querySelector('main h1')?.textContent).toBe(title);
    expect(document.querySelectorAll('main section').length).toBeGreaterThan(5);
    expect(
      [...document.querySelectorAll('script[type="application/ld+json"]')]
        .map((node) => node.textContent)
        .join('\n'),
    ).toMatch(/HowTo|FAQPage/);
    expect(document.querySelector('script[type="module"]')).not.toBeNull();
  }
});

it.each([
  ['privacy', 'Privacy Policy', 'google-user-data'],
  ['terms', 'Terms of Service', 'application'],
])(
  'builds complete English %s without JavaScript and links to the governing original',
  (page, title, section) => {
    const html = assets.get(`en/${page}/index.html`);
    expect(html).toBeDefined();
    const { document } = parseHTML(html!);
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe(`${title} | Pufu Lens`);
    expect(document.querySelector('main h1')?.textContent).toBe(title);
    expect(document.querySelector(`#${section} h2`)).not.toBeNull();
    expect(document.querySelectorAll('main section').length).toBeGreaterThanOrEqual(10);
    expect(document.querySelector(`a[href="/${page}"]`)).not.toBeNull();
    for (const path of ['/en/privacy', '/en/terms'])
      expect(document.querySelector(`a[href="${path}"]`)).not.toBeNull();
    expect(document.querySelector('script[type="module"]')).toBeNull();
    expect(document.querySelector('script[src="/theme.js"]')).not.toBeNull();
    expect(document.querySelector('main')?.textContent).toContain('Japanese original');
    expect(document.querySelector('#contact a')?.getAttribute('href')).toBe('/en/faq#faq-contact');
  },
);

it('the Japanese legal originals keep language-stable section and footer links without JavaScript', () => {
  const { document } = parseHTML(assets.get('terms/index.html')!);
  for (const path of [
    '/privacy#publication',
    '/privacy#processors',
    '/privacy#retention',
    '/en/terms',
  ]) {
    expect(document.querySelector(`a[href="${path}"]`)).not.toBeNull();
  }
  expect(document.querySelector('script[type="module"]')).toBeNull();
});
