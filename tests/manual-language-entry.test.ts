import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act } from 'react';
import type { Root } from 'react-dom/client';
import { parseHTML } from 'linkedom';
import { api } from '../src/lib/api';

const { roots } = vi.hoisted(() => ({ roots: [] as Root[] }));
vi.mock('react-dom/client', async (original) => {
  const actual = await original<typeof import('react-dom/client')>();
  return {
    ...actual,
    createRoot(container: Parameters<typeof actual.createRoot>[0]) {
      const root = actual.createRoot(container);
      roots.push(root);
      return root;
    },
  };
});
vi.mock('../src/lib/api', async (original) => ({
  ...(await original<typeof import('../src/lib/api')>()),
  api: vi.fn(),
}));
let document: Document;
let primary: { language: string };
let saved: string | null;
beforeEach(() => {
  vi.resetModules();
  const dom = parseHTML('<html><head></head><body><div id="root"></div></body></html>');
  document = dom.document as unknown as Document;
  primary = { language: 'en-US' };
  saved = null;
  vi.stubGlobal(
    'window',
    new Proxy(dom.window, {
      get(target, key) {
        return key === 'navigator' ? primary : Reflect.get(target, key);
      },
    }),
  );
  vi.stubGlobal('document', document);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Object.defineProperties(window, {
    location: { configurable: true, value: { pathname: '/manual', search: '', hash: '' } },
    localStorage: { configurable: true, value: { getItem: () => saved, setItem() {} } },
    matchMedia: {
      configurable: true,
      value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    },
  });
  vi.mocked(api).mockResolvedValue({
    user: {
      id: 'account',
      name: 'User',
      bio: '',
      avatar_url: null,
      language: 'ja',
      onboarding_completed_at: '2026-10-30',
    },
  });
});
afterEach(async () => {
  for (const root of roots.splice(0)) await act(async () => root.unmount());
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
it.each([
  ['/manual', 'en-US', null, 'ユーザーマニュアル', '/privacy', '/public/projects'],
  ['/manual', 'ja-JP', 'en', 'ユーザーマニュアル', '/privacy', '/public/projects'],
  ['/en/manual', 'ja-JP', null, 'User manual', '/en/privacy', '/en/public/projects'],
  ['/en/manual', 'ja-JP', 'ja', 'User manual', '/en/privacy', '/en/public/projects'],
])(
  'manual URL %s forces its language over browser %s and saved %s',
  async (pathname, browser, preference, heading, privacy, directory) => {
    primary.language = browser;
    saved = preference;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname, search: '', hash: '' },
    });
    await act(async () => {
      await import('../src/main');
      await vi.dynamicImportSettled();
    });
    expect(document.querySelector('h1')?.textContent).toBe(heading);
    expect(document.querySelector(`a[href="${privacy}"]`)).not.toBeNull();
    expect(document.querySelector(`a[href="${directory}"]`)).not.toBeNull();
    const skills = document.querySelector('#skills');
    expect(skills).not.toBeNull();
    expect(skills?.querySelector('pre code')?.textContent).toBe(
      'npx skills add https://github.com/dyson-yamashita/pufu-lens-stock/tree/main/skills --skill deepen-questions -g',
    );
    expect(skills?.querySelectorAll('pre code')[1]?.textContent).toBe(
      'npx skills add https://github.com/dyson-yamashita/pufu-lens-stock/tree/main/skills --skill support-pufu -g',
    );
    expect(
      skills?.querySelector(
        'a[href="https://github.com/dyson-yamashita/pufu-lens-stock/tree/main/skills"]',
      ),
    ).not.toBeNull();
    expect(api).toHaveBeenCalledWith(
      '/api/v1/me',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(document.querySelector('.pufi-invitation')?.textContent).toBe(
      pathname === '/manual' ? '何かお困りですか？' : 'May I help?',
    );
  },
);

it('keeps the manual public without showing a feedback entry when signed out', async () => {
  vi.mocked(api).mockRejectedValue(new Error('Unauthorized'));
  await act(async () => {
    await import('../src/main');
    await vi.dynamicImportSettled();
  });
  expect(document.querySelector('h1')?.textContent).toBe('ユーザーマニュアル');
  expect(document.querySelector('.pufi-feedback')).toBeNull();
});
