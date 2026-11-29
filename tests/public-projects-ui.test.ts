import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { parseHTML } from 'linkedom';
import PublicProjectPage from '../src/features/public-projects';
import FeaturedPublicProjects from '../src/features/public-projects/FeaturedPublicProjects';
import { PublicProjectDirectory } from '../src/features/public-projects/PublicProjectDirectory';
import { PublicStockCard } from '../src/features/public-projects/PublicStocks';
import { api } from '../src/lib/api';
import { setLanguage } from '../src/i18n/i18n';
import type { PublicStock } from '../shared/public-project';

vi.mock('../src/features/public-projects/PublicPufuScore', () => ({
  default: ({ phase }: { phase: number }) =>
    createElement('div', { 'data-testid': 'score' }, `第${phase}局面の本文と画像`),
}));
vi.mock('../src/lib/api', () => ({ api: vi.fn(), send: vi.fn() }));
const stock: PublicStock = {
  id: 'stock',
  view_count: 12,
  title: 'ストックのタイトル',
  source_url: 'https://example.com/a',
  domain: 'example.com',
  created_at: '2026-10-18',
  summary: { overview: '記事の要約', keyPoints: ['詳細で確認する記事の要点'], topics: ['テーマ'] },
};
const aiQuestion = {
  id: 'ai',
  text: 'AIが生成した問い',
  source: 'ai',
  stock_id: 'stock',
  article_title: stock.title,
  created_at: '2026-10-18',
  pufu_count: 1,
};
const userQuestion = {
  ...aiQuestion,
  id: 'user',
  text: '自分の問い',
  source: 'user',
  pufu_count: 0,
};
let pufuTitle: string | null;
let root: Root;
let document: Document;
beforeEach(() => {
  delete stock.images;
  delete stock.og_image_url;
  pufuTitle = null;
  setLanguage('ja');
  const dom = parseHTML('<html><body><div id="root"></div></body></html>');
  document = dom.document as unknown as Document;
  vi.stubGlobal('window', dom.window);
  vi.stubGlobal('document', document);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Object.defineProperty(window, 'location', { configurable: true, value: { hash: '#stocks' } });
  Object.defineProperty(window, 'scrollTo', { configurable: true, value: vi.fn() });
  vi.mocked(api).mockImplementation(async (path) => {
    const url = new URL(path, 'https://example.com');
    if (url.pathname === '/api/public/projects/project')
      return {
        project: {
          public_id: 'project',
          name: '公開プロジェクト',
          public_description: '',
          stock_count: 1,
          question_count: 2,
          pufu_count: 1,
        },
      };
    if (url.pathname.endsWith('/stocks/stock'))
      return { stock, questions: [aiQuestion, userQuestion], page: 1, total: 2, has_more: false };
    if (url.pathname.endsWith('/stocks'))
      return { items: [stock], total: 1, page: 1, has_more: false };
    if (url.pathname.endsWith('/pufus/pufu'))
      return {
        pufu: {
          id: 'pufu',
          title: pufuTitle,
          task: '問いから考える課題',
          current_phase: 1,
          updated_at: '2026-10-18',
          question_id: 'ai',
          question_text: aiQuestion.text,
          questions: [aiQuestion, userQuestion],
          stocks: [
            { id: stock.id, title: stock.title },
            { id: 'second', title: '二つ目の記事' },
          ],
          score: {},
        },
      };
    if (url.pathname.endsWith('/pufus'))
      return {
        items: [
          {
            id: 'pufu',
            title: pufuTitle,
            task: '問いから考える課題',
            latest_gaining_goal: '最新局面で目指す獲得目標',
            current_phase: 1,
            updated_at: '2026-10-18',
          },
        ],
        total: 1,
        page: 1,
        has_more: false,
      };
    if (url.pathname.endsWith('/questions/ai'))
      return {
        question: aiQuestion,
        stock,
        pufus: [
          {
            id: 'pufu',
            title: pufuTitle,
            task: '問いから考える課題',
            current_phase: 1,
            updated_at: '2026-10-18',
          },
        ],
        has_more: false,
      };
    if (url.pathname.endsWith('/questions'))
      return { items: [aiQuestion, userQuestion], total: 2, page: 1, has_more: false };
    throw new Error('想定外の取得先: ' + path);
  });
  root = createRoot(document.getElementById('root')!);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
async function render(hash = '#stocks') {
  window.location.hash = hash;
  await act(async () => {
    root.render(createElement(PublicProjectPage, { publicId: 'project' }));
  });
}
async function navigate(hash: string) {
  await act(async () => {
    window.location.hash = hash;
    window.dispatchEvent(new window.Event('hashchange'));
  });
}

it.each([
  { scenario: '指定あり', publicIds: ['project-z', 'project-a'] },
  { scenario: '指定なし', publicIds: [] },
])('トップは一覧へのリンクと指定されたカードを表示する（$scenario）', async ({ publicIds }) => {
  vi.mocked(api).mockResolvedValue({
    items: publicIds.map((publicId) => ({
      public_id: publicId,
      name: publicId,
      stock_count: 1,
      question_count: 1,
      pufu_count: 1,
    })),
  });
  await act(async () => root.render(createElement(FeaturedPublicProjects)));

  expect(api).toHaveBeenCalledWith('/api/public/featured-projects', expect.anything());
  expect(document.querySelector('a[href="/public/projects"]')?.textContent).toBe(
    '公開プロジェクト一覧',
  );
  expect(
    [...document.querySelectorAll('a.public-project-card')].map((card) =>
      card.getAttribute('href'),
    ),
  ).toEqual(publicIds.map((id) => `/p/${id}`));
});

it('並び順の変更で先頭に戻り、ページ送りでも選んだ順序を使う', async () => {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: new URL('https://example.com/public/projects'),
  });
  const replaceState = vi.fn((_state, _unused, path: string) => {
    window.location.href = new URL(path, window.location.href).href;
  });
  Object.defineProperty(window, 'history', { configurable: true, value: { replaceState } });
  vi.mocked(api).mockImplementation(async (path) => {
    const page = Number(new URL(path, 'https://example.com').searchParams.get('page'));
    return {
      page,
      has_more: page === 1,
      items: [
        {
          public_id: `project-${page}`,
          name: `プロジェクト ${page}`,
          stock_count: 0,
          question_count: 0,
          pufu_count: 0,
        },
      ],
    };
  });
  await act(async () => root.render(createElement(PublicProjectDirectory)));

  expect(document.querySelector('main h1')?.textContent).toBe('公開プロジェクト一覧');
  expect(document.querySelector('.public-project-card')?.getAttribute('href')).toBe('/p/project-1');
  const next = [...document.querySelectorAll<HTMLButtonElement>('.public-pagination button')].find(
    (button) => button.textContent === '次へ',
  );
  await act(async () => next!.click());

  expect(api).toHaveBeenCalledWith('/api/public/projects?page=2', expect.anything());
  expect(replaceState).toHaveBeenCalledWith(null, '', '/public/projects?page=2');
  expect(document.querySelector('.public-project-card')?.getAttribute('href')).toBe('/p/project-2');

  const sort = document.querySelector(
    '.public-directory-sort select',
  )! as unknown as HTMLSelectElement;
  await act(async () => {
    for (const option of sort.options) option.selected = option.value === 'oldest';
    sort.dispatchEvent(new window.Event('change', { bubbles: true }));
  });
  expect(api).toHaveBeenLastCalledWith(
    '/api/public/projects?page=1&sort=oldest',
    expect.anything(),
  );
  expect(replaceState).toHaveBeenLastCalledWith(null, '', '/public/projects?sort=oldest');
  expect(document.querySelector('.public-project-card')?.getAttribute('href')).toBe('/p/project-1');

  const nextSorted = [
    ...document.querySelectorAll<HTMLButtonElement>('.public-pagination button'),
  ].find((button) => button.textContent === '次へ');
  await act(async () => nextSorted!.click());
  expect(api).toHaveBeenLastCalledWith(
    '/api/public/projects?page=2&sort=oldest',
    expect.anything(),
  );
  expect(replaceState).toHaveBeenLastCalledWith(null, '', '/public/projects?sort=oldest&page=2');
});

it('公開ストックの一覧と詳細で添付画像を切り替え、一覧ではOGP画像も要約の下に表示する', async () => {
  stock.images = ['first', 'second'].map((id) => ({
    id,
    filename: `${id}.png`,
    url: `/api/public/projects/project/stocks/stock/images/${id}`,
    content_type: 'image/png',
    size: 100,
    created_at: '2026-11-08',
  }));
  stock.og_image_url = '/api/public/projects/project/stocks/stock/og-image';
  await render();
  const card = document.querySelector('.public-stock-card')!;
  const carousel = card.querySelector('.public-summary + .article-image-previews')!;
  const preview = carousel.querySelector('a[href="#stock/stock"]');
  expect(preview?.querySelector('img')?.getAttribute('src')).toBe(stock.images[0].url);
  expect(carousel.querySelector('.stock-image-caption')).toBeNull();
  expect(carousel.nextElementSibling?.querySelector('.stock-og-image')?.getAttribute('src')).toBe(
    stock.og_image_url,
  );
  await act(async () =>
    carousel.querySelector<HTMLButtonElement>('[aria-label="次の画像"]')!.click(),
  );
  expect(preview?.querySelector('img')?.getAttribute('src')).toBe(stock.images[1].url);
  expect(window.location.hash).toBe('#stocks');

  await navigate('#stock/stock');
  const summary = document.querySelector('.public-stock-detail .public-summary')!;
  expect(summary.nextElementSibling?.className).toBe('stock-image-carousel');
  await act(async () =>
    document.querySelector<HTMLButtonElement>('[aria-label="次の画像"]')!.click(),
  );
  const image = document.querySelector('.stock-image-carousel button[aria-haspopup="dialog"] img');
  expect(image?.getAttribute('alt')).toBe('second.png');
  expect(image?.getAttribute('src')).toBe(stock.images[1].url);
});
it('プロジェクト取得中は public-main にレイアウト骨格を出し短い loading だけにしない', async () => {
  let resolveProject!: (value: unknown) => void;
  const load = vi.mocked(api).getMockImplementation()!;
  vi.mocked(api).mockImplementation((url, options) => {
    if (new URL(url, 'https://example.com').pathname === '/api/public/projects/project') {
      return new Promise((resolve) => {
        resolveProject = resolve;
      });
    }
    return load(url, options);
  });
  await act(async () => {
    root.render(createElement(PublicProjectPage, { publicId: 'project' }));
  });
  const main = document.querySelector('main.public-main');
  expect(main?.querySelector('.public-page-skeleton')).not.toBeNull();
  expect(main?.querySelector('.public-content-skeleton')).not.toBeNull();
  expect(main?.querySelector('.public-message')).toBeNull();
  await act(async () => {
    resolveProject({
      project: {
        public_id: 'project',
        name: '公開プロジェクト',
        public_description: '',
        stock_count: 1,
        question_count: 2,
        pufu_count: 1,
      },
    });
  });
  expect(document.querySelector('.public-page-skeleton')).toBeNull();
  expect(document.querySelector('h1')?.textContent).toBe('公開プロジェクト');
});

it('一覧取得中はコンテンツ領域の骨格を保ち、読み込み文言だけで縮まない', async () => {
  let resolveStocks!: (value: unknown) => void;
  const load = vi.mocked(api).getMockImplementation()!;
  vi.mocked(api).mockImplementation((url, options) => {
    if (new URL(url, 'https://example.com').pathname.endsWith('/stocks')) {
      return new Promise((resolve) => {
        resolveStocks = resolve;
      });
    }
    return load(url, options);
  });
  await act(async () => {
    root.render(createElement(PublicProjectPage, { publicId: 'project' }));
  });
  expect(document.querySelector('h1')?.textContent).toBe('公開プロジェクト');
  expect(document.querySelector('.public-content-skeleton')).not.toBeNull();
  expect(document.querySelector('.public-message')).toBeNull();
  await act(async () => {
    resolveStocks({ items: [stock], total: 1, page: 1, has_more: false });
  });
  expect(document.querySelector('.public-content-skeleton')).toBeNull();
  expect(document.querySelector('.public-stock-card')).not.toBeNull();
});

it('一覧のストックは詳細へのリンクで、要点は詳細で関連する問いとともに表示する', async () => {
  await render();
  const card = document.querySelector('.public-stock-card');
  expect(card?.querySelector('h3 a')?.getAttribute('href')).toBe('#stock/stock');
  expect(card?.querySelector('.public-topics')?.textContent).toBe('テーマ');
  expect(document.querySelector('.public-view-count')).toBeNull();
  expect(document.body.textContent).not.toContain('要点を見る');
  expect(document.body.textContent).not.toContain('詳細で確認する記事の要点');
  expect(card?.querySelectorAll('a')).toHaveLength(1);
  expect(card?.querySelector('details,img')).toBeNull();
  expect(card?.textContent).not.toContain('詳細を見る');
  await navigate('#stock/stock');
  expect(document.querySelector('.public-view-count')).toBeNull();
  expect(document.body.textContent).toContain('詳細で確認する記事の要点');
  expect(document.body.textContent).toContain('関連する問い・気づき');
  expect(document.querySelector('a[href="#question/ai"]')?.textContent).toContain(
    'AIが生成した問い',
  );
  expect(document.querySelector('.question-labels')?.textContent).toContain('プ譜');
  expect(document.querySelector('a[href="https://example.com/a"]')?.getAttribute('target')).toBe(
    '_blank',
  );
  expect(document.querySelectorAll('input,textarea,[contenteditable]')).toHaveLength(0);
});
it('タイトルが空白のストックでも詳細リンクにドメインを表示する', async () => {
  await act(async () =>
    root.render(createElement(PublicStockCard, { stock: { ...stock, title: ' ' } })),
  );
  const link = document.querySelector('.public-stock-card h3 a');
  expect(link?.textContent).toBe(stock.domain);
  expect(link?.getAttribute('href')).toBe('#stock/stock');
});
it('本文採用モードはストック詳細に原文を表示し、問いの関連ストックは一覧カードで案内する', async () => {
  const text =
    '\n  原文 <img src=x onerror=alert(1)>\n https://example.com/a?x=1&y=2。\n' +
    '内容を省略しない。'.repeat(200) +
    '\n  ';
  const verbatimStock = {
    ...stock,
    summary: { overview: text, keyPoints: [], topics: [], verbatim: true },
  };
  const load = vi.mocked(api).getMockImplementation()!;
  vi.mocked(api).mockImplementation(async (url, options) => {
    const data = (await load(url, options)) as object;
    if (new URL(url, 'https://example.com').pathname.endsWith('/stocks'))
      return { ...data, items: [verbatimStock] };
    return { ...data, stock: verbatimStock };
  });
  await render();
  expect(document.querySelector('.public-stock-card .public-summary')?.textContent).toBe(text);
  await navigate('#stock/stock');
  const detail = document.querySelector('.public-stock-detail')!;
  expect(detail.querySelector('.public-summary')?.textContent).toBe(text);
  const link = detail.querySelector('.public-summary a')!;
  expect(link.getAttribute('href')).toBe('https://example.com/a?x=1&y=2');
  expect(link.getAttribute('target')).toBe('_blank');
  expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  expect(detail.textContent).not.toContain('要約はまだありません。');
  expect(detail.querySelector('.public-stock-points')).toBeNull();
  expect(detail.querySelector('img[onerror]')).toBeNull();
  await navigate('#question/ai');
  const card = document.querySelector('.public-stock-card')!;
  expect(card.querySelector('h4 a')?.getAttribute('href')).toBe('#stock/stock');
  expect(card.querySelector('.public-summary')?.textContent).toBe(text);
  expect(card.querySelector('.public-summary a,img[onerror]')).toBeNull();
  expect(document.querySelector('.public-stock-detail,.public-stock-points')).toBeNull();
});
it('問い一覧にはAI・プ譜のラベルを表示し、問いの詳細にはストックの概要カードを表示する', async () => {
  await render('#questions');
  const cards = document.querySelectorAll('.public-question-card');
  expect(cards[0].querySelector('.question-labels')?.textContent).toBe('AIプ譜');
  expect(cards[1].querySelector('.question-labels')?.textContent).toBe('ユーザー');
  expect(cards[0].querySelector('.public-card-footer')?.textContent).toContain('1件のプ譜');
  expect(cards[1].querySelector('.public-card-footer')).toBeNull();
  expect(document.body.textContent).not.toContain('詳細を見る');
  expect(document.body.textContent).not.toContain('詳細で確認する記事の要点');
  expect(document.body.textContent).not.toContain('要点を見る');
  await navigate('#question/ai');
  expect(document.body.textContent).not.toContain('詳細で確認する記事の要点');
  expect(document.querySelector('.public-stock-card .public-summary')?.textContent).toBe(
    '記事の要約',
  );
  expect(document.body.textContent).toContain('問いから考える課題');
  expect(document.querySelector('.question-labels')?.textContent).toBe('AIプ譜');
});
it('公開した問いの複数のストックを表示し、プ譜カードの右矢印を出さない', async () => {
  const load = vi.mocked(api).getMockImplementation()!;
  vi.mocked(api).mockImplementation(async (url, options) => {
    if (url.includes('/questions/ai?'))
      return {
        question: {
          ...aiQuestion,
          stocks: [
            { id: 'stock', title: stock.title },
            { id: 'second', title: '二つ目の記事' },
          ],
        },
        stock,
        stocks: [stock, { ...stock, id: 'second', title: '二つ目の記事' }],
        pufus: [
          {
            id: 'pufu',
            title: pufuTitle,
            task: '問いから考える課題',
            current_phase: 1,
            updated_at: '2026-10-18',
          },
        ],
        has_more: false,
      };
    return load(url, options);
  });
  await render('#question/ai');
  expect(document.querySelectorAll('.public-stock-card')).toHaveLength(2);
  expect(document.querySelector('a[href="#stock/second"]')?.textContent).toContain('二つ目の記事');
  expect(document.querySelector('.pufu-list-item .lucide-arrow-right')).toBeNull();
});
it.each([
  ['#stocks', '#stock/stock', 'stocks'],
  ['#questions', '#question/ai', 'questions'],
  ['#pufus', '#pufu/pufu?from=pufus', 'pufus'],
])('一覧 %s の2ページ目から詳細を開いて戻ると同じページを表示する', async (list, detail, path) => {
  const load = vi.mocked(api).getMockImplementation()!;
  vi.mocked(api).mockImplementation(async (url, options) => {
    const parsed = new URL(url, 'https://example.com');
    if (parsed.pathname === `/api/public/projects/project/${path}`) {
      const page = Number(parsed.searchParams.get('page'));
      return {
        items:
          path === 'stocks'
            ? [stock]
            : path === 'pufus'
              ? [
                  {
                    id: 'pufu',
                    title: pufuTitle,
                    task: '問いから考える課題',
                    current_phase: 1,
                    updated_at: '2026-10-18',
                  },
                ]
              : [aiQuestion],
        page,
        total: 13,
        has_more: page === 1,
      };
    }
    return load(url, options);
  });
  await render(list);
  const next = document.querySelectorAll<HTMLButtonElement>('.public-pagination button')[1];
  await act(async () => next.click());
  expect(document.querySelector('.public-pagination')?.textContent).toContain('2ページ');
  await navigate(detail);
  expect(document.querySelector('.public-pagination')).toBeNull();
  await navigate(list);
  expect(document.querySelector('.public-pagination')?.textContent).toContain('2ページ');
  expect(vi.mocked(api).mock.calls.at(-1)?.[0]).toBe(`/api/public/projects/project/${path}?page=2`);
});

it('プ譜タブから一覧・詳細を閲覧し、戻るとプ譜タブへ戻る', async () => {
  await render('#pufus');
  expect(document.querySelector('.public-tabs a[aria-current="page"]')?.getAttribute('href')).toBe(
    '#pufus',
  );
  const help = document.querySelector('.public-pufu-help');
  expect(help?.textContent).toContain(
    'プ譜は、目指すゴールと打ち手を1枚にまとめた思考の地図です。局面ごとに振り返りながら更新します。',
  );
  expect(help?.querySelector('a')?.getAttribute('href')).toBe('/manual#pufu');
  expect(help?.querySelector('a')?.textContent).toBe('プ譜について詳しく');
  const card = document.querySelector('.public-pufu-card');
  expect(card?.textContent).toContain('問いから考える課題');
  expect(card?.querySelector('.public-pufu-goal')).toBeNull();
  expect(card?.textContent).toContain('第1局面');
  expect(card?.getAttribute('href')).toBe('#pufu/pufu?from=pufus');
  await navigate('#pufu/pufu?from=pufus');
  expect(
    document.querySelector('.public-pufu-help')?.querySelector('a')?.getAttribute('href'),
  ).toBe('/manual#pufu');
  const task = document.querySelector('section[aria-label="課題"]');
  const questions = document.querySelector('details.pufu-related-questions');
  expect(task?.querySelector('h3')?.textContent).toBe('課題');
  expect(task?.querySelector('li')?.textContent).toBe('問いから考える課題');
  expect(questions?.querySelector('summary')?.textContent).toBe('関連する問い・気づき');
  expect(questions?.hasAttribute('open')).toBe(false);
  expect(questions?.querySelector('li a')?.getAttribute('href')).toBe('#question/ai');
  expect(questions?.querySelector('li a')?.textContent).toBe('AIが生成した問い');
  expect([...questions!.querySelectorAll('li a')].map((link) => link.textContent)).toEqual([
    'AIが生成した問い',
    '自分の問い',
  ]);
  const stocks = document.querySelector('details.pufu-related-stocks');
  expect(stocks?.hasAttribute('open')).toBe(false);
  expect([...stocks!.querySelectorAll('li a')].map((link) => link.getAttribute('href'))).toEqual([
    '#stock/stock',
    '#stock/second',
  ]);
  expect(stocks?.textContent).toContain('二つ目の記事');
  const back = document.querySelector('section > a.text-link');
  expect(back?.textContent).toContain('プ譜の一覧に戻る');
  expect(back?.getAttribute('href')).toBe('#pufus');
  expect(document.querySelector('.public-tabs a[aria-current="page"]')?.getAttribute('href')).toBe(
    '#pufus',
  );
  expect(document.querySelectorAll('input,textarea,[contenteditable]')).toHaveLength(0);
  await navigate('#pufus');
  expect(document.querySelector('.public-pufu-card')?.textContent).toContain('問いから考える課題');
});

it('ストック・問いタブではプ譜ヘルプを出さない', async () => {
  await render('#stocks');
  expect(document.querySelector('.public-pufu-help')).toBeNull();
  await navigate('#questions');
  expect(document.querySelector('.public-pufu-help')).toBeNull();
  await navigate('#question/ai');
  expect(document.querySelector('.public-pufu-help')).toBeNull();
  await navigate('#stock/stock');
  expect(document.querySelector('.public-pufu-help')).toBeNull();
});

it('英語のプ譜タブでは定義とマニュアルリンクを英語で出す', async () => {
  setLanguage('en');
  await render('#pufus');
  const help = document.querySelector('.public-pufu-help');
  expect(help?.textContent).toContain(
    'Pufu is a one-page thinking map of a goal and the moves toward it, updated phase by phase with reflections.',
  );
  expect(help?.querySelector('a')?.getAttribute('href')).toBe('/en/manual#pufu');
  expect(help?.querySelector('a')?.textContent).toBe('Learn more about Pufu');
  expect(document.querySelector('.public-tabs a[href="#pufus"]')?.textContent).toContain('Pufu');
});
it('プ譜がない場合は空の状態を表示する', async () => {
  const load = vi.mocked(api).getMockImplementation()!;
  vi.mocked(api).mockImplementation(async (url, options) =>
    url.includes('/pufus?')
      ? { items: [], total: 0, page: 1, has_more: false }
      : load(url, options),
  );
  await render('#pufus');
  expect(document.querySelector('.public-pufu-card')).toBeNull();
  expect(document.querySelector('.public-message')?.textContent).toContain(
    '公開できるプ譜はまだありません',
  );
});

it.each([
  ['ja', 1, '第1局面 · プ譜'],
  ['ja', 2, '第2局面 · 振り返り'],
  ['en', 1, 'Phase 1 · Pufu'],
  ['en', 2, 'Phase 2 · Reflection'],
] as const)('renders one complete phase label for %s phase %s', async (language, phase, label) => {
  const load = vi.mocked(api).getMockImplementation()!;
  vi.mocked(api).mockImplementation(async (url, options) => {
    if (new URL(url, 'https://example.com').pathname.endsWith('/pufus'))
      return {
        items: [
          { id: 'pufu', task: '保存した課題', current_phase: phase, updated_at: '2026-10-18' },
        ],
        total: 1,
        page: 1,
        has_more: false,
      };
    return load(url, options);
  });
  setLanguage(language);
  await render('#pufus');
  const card = document.querySelector('.public-pufu-card')!;
  expect(card.querySelector('h3')?.textContent).toBe('保存した課題');
  expect(card.querySelector('.public-help')?.textContent).toBe(label);
  expect(card.getAttribute('href')).toBe('#pufu/pufu?from=pufus');
});

it('公開プ譜は一覧と詳細に設定したタイトルを表示し、課題本文も保持する', async () => {
  pufuTitle = '短い公開タイトル';
  await render('#pufus');
  const card = document.querySelector('.public-pufu-card');
  expect(card?.querySelector('h3')?.textContent).toBe(pufuTitle);
  expect(card?.querySelector('.public-pufu-goal')?.textContent).toBe('最新局面で目指す獲得目標');
  expect(card?.textContent).not.toContain('問いから考える課題');
  await navigate('#pufu/pufu');
  expect(document.querySelector('h2.public-detail-title')?.textContent).toBe(pufuTitle);
  expect(document.querySelector('.public-pufu-context')?.textContent).toContain(
    '問いから考える課題',
  );
});

it('公開プ譜は最新から前後の局面へ移動し、先頭・末尾の矢印と表示内容を切り替える', async () => {
  const load = vi.mocked(api).getMockImplementation()!;
  vi.mocked(api).mockImplementation(async (url, options) => {
    const parsed = new URL(url, 'https://example.com');
    if (parsed.pathname.endsWith('/pufus/pufu')) {
      const result = (await load(url, options)) as { pufu: Record<string, unknown> };
      return {
        pufu: {
          ...result.pufu,
          current_phase: 3,
          phase: Number(parsed.searchParams.get('phase') ?? 3),
        },
      };
    }
    return load(url, options);
  });
  await render('#pufu/pufu?from=pufus');
  const assertPhase = (phase: number) => {
    expect(document.querySelector('.pufu-phase-number')?.textContent).toBe(`第${phase}局面`);
    expect(document.querySelector('[data-testid="score"]')?.textContent).toBe(
      `第${phase}局面の本文と画像`,
    );
    expect(Boolean(document.querySelector('button[aria-label="前の局面へ"]'))).toBe(phase > 1);
    expect(Boolean(document.querySelector('button[aria-label="次の局面へ"]'))).toBe(phase < 3);
    expect(document.querySelectorAll('input,textarea,[contenteditable]')).toHaveLength(0);
  };
  const move = async (label: string) =>
    act(async () =>
      document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click(),
    );
  assertPhase(3);
  await move('前の局面へ');
  assertPhase(2);
  expect(document.querySelector('.public-pufu-context + .public-badge')?.textContent).toContain(
    '振り返り',
  );
  await move('前の局面へ');
  assertPhase(1);
  await move('次の局面へ');
  assertPhase(2);
  await move('次の局面へ');
  assertPhase(3);
  await navigate('#pufus');
  await navigate('#pufu/pufu?from=pufus');
  assertPhase(3);
});

it('個別URLを直接開くと該当のプ譜を表示し、戻り先も通常URLになる', async () => {
  window.location.pathname = '/p/project/pufus/pufu';
  window.location.search = '?from=pufus';
  await render('');
  expect(document.querySelector('section[aria-label="課題"]')?.textContent).toContain(
    '問いから考える課題',
  );
  expect(
    document.querySelector('a.text-link[href="/p/project?view=pufus"]')?.textContent,
  ).toContain('プ譜の一覧に戻る');
  expect(document.querySelector('a[href="/p/project/questions/ai"]')?.textContent).toContain(
    'AIが生成した問い',
  );
});

it.each(['stocks/stock', 'questions/ai'])(
  '個別URLのページ番号をJS起動後も維持する: %s',
  async (detail) => {
    window.location.pathname = `/p/project/${detail}`;
    window.location.search = '?page=2';
    await render('');
    expect(api).toHaveBeenCalledWith(
      `/api/public/projects/project/${detail}?page=2`,
      expect.anything(),
    );
  },
);

it('詳細のページ送りでURLを更新し、共有・再読込で同じページを参照できる', async () => {
  window.location.pathname = '/p/project/questions/ai';
  window.location.search = '?page=2';
  window.location.href = 'https://example.com/p/project/questions/ai?page=2';
  const replaceState = vi.fn();
  Object.defineProperty(window, 'history', { configurable: true, value: { replaceState } });
  await render('');
  const previous = [...document.querySelectorAll('button')].find(
    (button) => button.textContent === '前へ',
  )!;
  await act(async () => previous.click());
  expect(replaceState).toHaveBeenCalledWith(null, '', '/p/project/questions/ai');
  expect(api).toHaveBeenCalledWith(
    '/api/public/projects/project/questions/ai?page=1',
    expect.anything(),
  );
});
