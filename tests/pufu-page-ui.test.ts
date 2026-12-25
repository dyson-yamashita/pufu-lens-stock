import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, createElement, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { parseHTML } from 'linkedom';
import { TrialContext } from '../src/features/trial/context';
import { createTrialData } from '../src/features/trial/data';
import PufuPage from '../src/features/pufu/PufuPage';
import { api, send } from '../src/lib/api';
import { setLanguage } from '../src/i18n/i18n';
import { elementKeys, type Pufu, type PufuScore } from '../shared/pufu';

vi.mock('../src/lib/api', () => ({ api: vi.fn(), send: vi.fn() }));
vi.mock('../src/features/pufu/PufuEditor', () => {
  throw new TypeError('Failed to fetch dynamically imported module');
});

const node = (uuid: string) => ({
  uuid,
  text: uuid,
  comment: { color: 'green' as const, text: '' },
});
const score: PufuScore = {
  gainingGoal: node('goal'),
  winCondition: node('win'),
  purposes: [],
  elements: Object.fromEntries(elementKeys.map((key) => [key, node(key)])) as PufuScore['elements'],
};
const pufu: Pufu = {
  id: 'pufu',
  is_favorite: 0,
  question_id: 'question',
  project_id: 'project',
  task: '作成した課題',
  status: 'ready',
  error: null,
  model: 'test',
  editor_version: '0.9.14',
  revision: 1,
  current_phase: 1,
  generation: 1,
  created_at: '2026-10-16T00:00:00.000Z',
  updated_at: '2026-10-16T00:00:00.000Z',
  score,
  phases: [
    {
      number: 1,
      score,
      created_at: '2026-10-16T00:00:00.000Z',
      updated_at: '2026-10-16T00:00:00.000Z',
    },
  ],
  context: {
    question: { id: 'question', text: '保存した問い', source: 'user' },
    task: '作成した課題',
    project: { id: 'project', name: 'プロジェクト', description: '' },
    stock: null,
    userMemory: null,
    projectMemory: null,
  },
};
let root: Root;
let document: Document;
let stored: Map<string, string>;
let reload: ReturnType<typeof vi.fn>;
let online: boolean;
const href = 'https://lens.example.com/#pufu/pufu';

beforeEach(() => {
  const dom = parseHTML('<html><body><div id="root"></div></body></html>');
  document = dom.document as unknown as Document;
  stored = new Map();
  reload = vi.fn();
  online = true;
  vi.stubGlobal('window', dom.window);
  vi.stubGlobal('document', document);
  vi.stubGlobal('navigator', {
    get onLine() {
      return online;
    },
  });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Object.defineProperty(window, 'location', { configurable: true, value: { href, reload } });
  Object.defineProperty(window, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    },
  });
  vi.mocked(api).mockResolvedValue({ pufu });
  root = createRoot(document.getElementById('root')!);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});
async function render(trial = false) {
  await act(async () => {
    root.render(
      createElement(
        StrictMode,
        null,
        createElement(
          TrialContext.Provider,
          { value: trial ? { ...createTrialData(), reset: vi.fn() } : null },
          'アプリのメニュー',
          createElement(PufuPage, {
            onDeleted: vi.fn(),
            id: trial ? 'time' : 'pufu',
            onQuestion: vi.fn(),
            onBack: vi.fn(),
            onGuard: vi.fn(),
          }),
        ),
      ),
    );
  });
}

it('プ譜の詳細でもお気に入りを登録・解除でき、本文を保持する', async () => {
  vi.mocked(send)
    .mockResolvedValueOnce({ id: 'pufu', is_favorite: 1 })
    .mockResolvedValueOnce({ id: 'pufu', is_favorite: 0 });
  await render();
  const star = document.querySelector<HTMLButtonElement>('.pufu-favorite')!;
  expect(star).not.toBeNull();
  await act(async () => star.click());
  expect(star.getAttribute('aria-pressed')).toBe('true');
  expect(document.body.textContent).toContain('作成した課題');
  await act(async () => star.click());
  expect(star.getAttribute('aria-pressed')).toBe('false');
});

it('生成中の詳細でも古いポーリングが登録済みの星を上書きしない', async () => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  const intervals = vi.spyOn(window, 'setInterval');
  const generating = { ...pufu, status: 'generating', score: null };
  vi.mocked(api).mockResolvedValue({ pufu: generating });
  vi.mocked(send).mockResolvedValue({ id: 'pufu', is_favorite: 1 });
  await render();
  let resolve!: (value: unknown) => void;
  vi.mocked(api).mockImplementationOnce(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const poll = intervals.mock.calls.at(-1)![0];
  await act(async () => poll());
  const star = document.querySelector<HTMLButtonElement>('.pufu-favorite')!;
  await act(async () => star.click());
  expect(star.getAttribute('aria-pressed')).toBe('true');
  await act(async () => resolve({ pufu: generating }));
  expect(star.getAttribute('aria-pressed')).toBe('true');
  expect(document.body.textContent).toContain('作成した課題');
});

it('修正した勝利条件の再検証を英語で全6ステップの最後と表示する', async () => {
  setLanguage('en');
  vi.mocked(api).mockResolvedValue({
    pufu: {
      ...pufu,
      status: 'generating',
      score: null,
      generation_progress: { stage: 'review_repaired', attempt: 1, status: 'running' },
    },
  });
  await render();
  const progress = document.querySelector('[role="status"]')?.textContent;
  expect(progress).toContain('Step 6 of 6');
  expect(progress).toContain('Verify the revised win condition');
  const segments = document.querySelector('.pufu-progress-steps[aria-hidden="true"]');
  expect(
    Array.from(segments?.children ?? [], (segment) => segment.getAttribute('data-state')),
  ).toEqual(['complete', 'complete', 'complete', 'complete', 'complete', 'current']);
});

it('エディター取得失敗でも画面と保存済みの文脈を残し、自動再読み込みは1回だけ行う', async () => {
  await render();
  expect(document.body.textContent).toContain('アプリのメニュー');
  expect(document.querySelector('h1')?.textContent).toBe('プ譜');
  expect(document.body.textContent).toContain('保存した問い');
  expect(document.body.textContent).toContain('作成した課題');
  expect(document.querySelector('[role="alert"]')?.textContent).toContain(
    'エディターを読み込めませんでした',
  );
  expect(reload).toHaveBeenCalledTimes(1);
});

it('試用中のエディター取得失敗では編集を残し、手動の再読み込みで初期化されると案内する', async () => {
  await render(true);
  expect(reload).not.toHaveBeenCalled();
  expect(stored.size).toBe(0);
  const alert = document.querySelector('[role="alert"]')!;
  expect(alert.textContent).toContain('再読み込みすると、サンプルが元に戻ります');
  expect(alert.textContent).not.toContain('保存されています');
  await act(async () => alert.querySelector('button')!.click());
  expect(reload).toHaveBeenCalledTimes(1);
});

it('問いなしのプ譜でも課題を表示し、プ譜一覧への戻り先を用意する', async () => {
  vi.mocked(api).mockResolvedValue({
    pufu: { ...pufu, question_id: null, context: { ...pufu.context, question: null } },
  });
  await render();
  expect(document.body.textContent).toContain('作成した課題');
  expect(document.querySelector('.back-link')?.textContent).toContain('プ譜の一覧に戻る');
  expect(document.querySelector('.pufu-context-questions')).toBeNull();
});

it('詳細上部には問い・気づきのリンクを残し、ストックは関連編集欄だけに表示する', async () => {
  const questions = [
    { id: 'question', text: '保存した問い' },
    { id: 'question-2', text: '別の気づき' },
    { id: 'question-3', text: '3つ目の問い' },
  ];
  const stocks = [{ id: 'stock', title: '関連する記事' }];
  vi.mocked(api).mockResolvedValue({ pufu: { ...pufu, questions, stocks } });
  await render();
  const context = document.querySelector('.pufu-context')!;
  expect(
    [...context.querySelectorAll('.pufu-context-label')].filter(
      (label) => label.textContent === '問い・気づき',
    ),
  ).toHaveLength(0);
  const sections = [...context.querySelectorAll('details')];
  expect(sections.map((section) => section.querySelector('summary')?.textContent)).toEqual([
    '関連する問い・気づき',
  ]);
  expect(context.textContent).not.toContain('関連する記事');
  expect(
    document.querySelector('.pufu-relations .relation-selected input[value="stock"]'),
  ).toBeTruthy();
  expect(sections.every((section) => !section.hasAttribute('open'))).toBe(true);
  expect(
    [...context.querySelectorAll('.pufu-context-questions li')].map((li) => li.textContent),
  ).toEqual(questions.map((question) => question.text));
});

it('再読み込み後も失敗した場合はループせず、画面のボタンから再試行できる', async () => {
  await render();
  expect(reload).toHaveBeenCalledTimes(1);
  await act(async () => root.unmount());
  root = createRoot(document.getElementById('root')!);
  reload.mockClear();
  await render();
  expect(reload).not.toHaveBeenCalled();
  const button = [...document.querySelectorAll('button')].find(
    (button) => button.textContent === '画面を再読み込み',
  )!;
  expect(button).toBeDefined();
  await act(async () => button.click());
  expect(reload).toHaveBeenCalledTimes(1);
});

it.each(['offline', 'unavailable-storage'])(
  '自動復帰できない環境でも画面に再読み込み操作を表示する: %s',
  async (mode) => {
    if (mode === 'offline') online = false;
    else
      Object.defineProperty(window, 'sessionStorage', {
        configurable: true,
        get() {
          throw new Error('Storage is unavailable');
        },
      });
    await render();
    expect(reload).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('画面を再読み込み');
  },
);
