import { act, createElement, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { parseHTML } from 'linkedom';
import { afterEach, expect, it, onTestFinished, vi } from 'vitest';
import { api, send } from '../src/lib/api';
import { subscribeFeedback } from '../src/features/feedback/feedback-events';
import TrialProvider from '../src/features/trial/TrialProvider';
import { useTrial } from '../src/features/trial/context';

afterEach(() => vi.unstubAllGlobals());

it('B20 試用側の分岐を忘れた子でも初回描画前からAPI送信と計測を止め、リセット後も解除しない', async () => {
  const { window, document } = parseHTML('<div id="root"></div>');
  vi.stubGlobal('window', window);
  vi.stubGlobal('document', document);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Object.assign(window, { history: { replaceState() {} }, scrollTo() {} });
  const fetch = vi.fn(async () => Response.json({}));
  vi.stubGlobal('fetch', fetch);
  const events = vi.fn();
  onTestFinished(subscribeFeedback(events));
  const root = createRoot(document.getElementById('root')!);
  const firstRequests: Promise<unknown>[] = [];
  let reset: () => void;
  function MissingTrialCheck() {
    reset = useTrial()!.reset;
    useLayoutEffect(() => {
      firstRequests.push(api('/api/v1/projects').catch((error: unknown) => error));
    }, []);
    return null;
  }
  const blocked = { status: 403 };
  try {
    await act(async () =>
      root.render(createElement(TrialProvider, { children: createElement(MissingTrialCheck) })),
    );
    expect(await Promise.all(firstRequests)).toMatchObject([blocked]);
    const input = { text: 'private-trial' };
    for (const attempt of [
      () => send('/api/v1/questions', input),
      () => send('/api/v1/pufus/time', input, 'PATCH'),
      () => api('/api/v1/stocks/memo', { method: 'DELETE' }),
      () => send('/api/v1/projects/meeting/pufus/generate', input),
      () => send('/api/v1/projects/meeting/publication', input, 'PATCH'),
      () => send('/api/v1/feedback', input),
      () => api('/api/config'),
      () => api('/api/v1/me?q=private-trial'),
      () => api('https://example.invalid/path'),
    ])
      await expect(attempt()).rejects.toMatchObject(blocked);
    await act(async () => reset());
    expect(await Promise.all(firstRequests)).toMatchObject([blocked, blocked]);
  } finally {
    await act(async () => root.unmount());
  }
  // 画面の破棄後も、遅れて動いた処理から送信も計測も始まらない。
  await expect(send('/api/v1/comments', { body: 'private-trial' })).rejects.toMatchObject(blocked);
  expect(fetch).not.toHaveBeenCalled();
  expect(events).not.toHaveBeenCalled();
});
