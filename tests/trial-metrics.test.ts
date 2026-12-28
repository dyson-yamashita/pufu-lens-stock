import { afterEach, expect, it, vi } from 'vitest';
import { createTrialData } from '../src/features/trial/data';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function observe() {
  vi.stubEnv('PUFU_TRIAL_METRICS', 'true');
  const fetch = vi.fn(async (_path: string, _options: RequestInit) => {
    throw new Error('offline');
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

it('未変更のタイトル・関連・プ譜は反映に数えず、通信失敗やリセット後も初回だけを送る', () => {
  const fetch = observe();
  const data = createTrialData();
  data.metrics.started();
  data.metrics.started();
  data.metrics.editStarted();
  const { pufu } = data.pufu('time');
  data.updateStock('memo', { title: data.stock('memo').stock.title });
  data.updateQuestion('time', { stock_ids: ['summary'], note: '' });
  data.updatePufu('time', { question_ids: ['time'], stock_ids: ['summary'] });
  const score = structuredClone(pufu.phases[0].score);
  score.purposes[0].measures[0].id = 'editor-id';
  data.applyPhase('time', 1, score, false);
  expect(fetch.mock.calls.map(([, options]) => options.body)).toEqual([
    'trial_started',
    'trial_edit_started',
  ]);
  data.updateQuestion('time', { text: 'private-trial' });
  const reset = createTrialData(data.metrics);
  reset.metrics.started();
  reset.metrics.editStarted();
  reset.addQuestion('private-trial', []);
  reset.metrics.login();
  reset.metrics.login();
  expect(fetch.mock.calls.map(([, options]) => options.body)).toEqual([
    'trial_started',
    'trial_edit_started',
    'trial_edit_applied',
    'trial_login_click:applied',
  ]);
  for (const [path, options] of fetch.mock.calls) {
    expect(path).toBe('/api/trial-metrics');
    expect(options).toEqual({
      method: 'POST',
      credentials: 'omit',
      mode: 'same-origin',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      headers: { 'Content-Type': 'application/x-trial-event' },
      body: expect.any(String),
    });
  }
});

it('ログインは編集に依存せず、停止中は送信しない', () => {
  const fetch = observe();
  createTrialData().metrics.login();
  vi.stubEnv('PUFU_TRIAL_METRICS', 'false');
  createTrialData().metrics.started();
  expect(fetch.mock.calls.map(([, options]) => options.body)).toEqual([
    'trial_login_click:unapplied',
  ]);
});
