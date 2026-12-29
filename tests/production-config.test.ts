import { describe, expect, it } from 'vitest';
import { stockWorker, trialWorker } from '../cloudflare.config';
import {
  productionAppUrl,
  productionResourceIds,
  searchIndexName,
} from '../scripts/production-config';

describe('任意の検索インデックス名', () => {
  it('未指定なら既存環境を維持し、設定済みの環境別名を使う', () => {
    expect(searchIndexName(undefined)).toBeUndefined();
    expect(searchIndexName('')).toBeUndefined();
    expect(searchIndexName('pufu-search-production')).toBe('pufu-search-production');
    expect(() => searchIndexName('https://private.example/secret')).toThrow('VECTORIZE_INDEX_NAME');
    expect(() => searchIndexName('x'.repeat(65))).toThrow('VECTORIZE_INDEX_NAME');
  });
});

describe('本番の workers.dev 公開', () => {
  const env = {
    APP_URL: 'https://Lens.Example.org/',
    D1_DATABASE_ID: '11111111-1111-4111-8111-111111111111',
    OAUTH_KV_ID: '11111111111111111111111111111111',
  };

  it('独自ドメインと本体・計測のオリジンを一致させ、開発時にはドメインを付けない', () => {
    expect(stockWorker('prod', env)).toMatchObject({
      domains: ['lens.example.org'],
      env: { APP_URL: { value: 'https://lens.example.org' } },
    });
    expect(trialWorker(env).triggers).toContainEqual(
      expect.objectContaining({ pattern: 'https://lens.example.org/api/trial-metrics*' }),
    );
    expect(stockWorker('development', env)).not.toHaveProperty('domains');
  });

  it.each(['https://*.example.org', 'https://127.0.0.1', 'https://[::1]'])(
    'カスタムドメインに使えないホストを拒否する %s',
    (APP_URL) => {
      expect(() => stockWorker('prod', { ...env, APP_URL })).toThrow('APP_URL');
    },
  );

  it('本番の本体は既存のカスタムドメインでのみ公開する', () => {
    const worker = stockWorker('prod', {
      APP_URL: 'https://pufu-lens.dev/',
      D1_DATABASE_ID: '11111111-1111-4111-8111-111111111111',
      OAUTH_KV_ID: '11111111111111111111111111111111',
    });
    expect(worker).toMatchObject({
      domains: ['pufu-lens.dev'],
      workersDev: false,
      previewUrls: false,
      unsafe: { metadata: { keep_bindings: ['plain_text', 'json', 'secret_text', 'secret_key'] } },
      env: {
        APP_URL: { type: 'text', value: 'https://pufu-lens.dev' },
        LOCAL_DEMO_ENABLED: { type: 'text', value: 'false' },
        DB: { type: 'd1', id: '11111111-1111-4111-8111-111111111111' },
        OAUTH_KV: { type: 'kv', id: '11111111111111111111111111111111' },
      },
    });
    expect(Object.values(worker.env)).not.toContainEqual({ type: 'secret' });
  });
});

describe('production APP_URL', () => {
  it('normalizes an HTTPS origin for OAuth callback URL concatenation', () => {
    expect(productionAppUrl('https://Stock.example.com/')).toBe('https://stock.example.com');
    expect(productionAppUrl('https://stock.example.com:8443')).toBe(
      'https://stock.example.com:8443',
    );
  });

  it.each([
    undefined,
    '',
    'not-a-url',
    'http://stock.example.com',
    'https://app.example.invalid',
    'https://localhost',
    'https://demo.localhost',
    'https://user:password@stock.example.com',
    'https://stock.example.com/app',
    'https://stock.example.com/?token=private',
    'https://stock.example.com/#fragment',
  ])('rejects an unusable production origin without echoing its value: %s', (value) => {
    expect(() => productionAppUrl(value)).toThrow('APP_URL');
    if (value) expect(() => productionAppUrl(value)).not.toThrow(value);
  });
});

describe('production resource IDs', () => {
  const valid = {
    D1_DATABASE_ID: '11111111-1111-4111-8111-111111111111',
    OAUTH_KV_ID: '11111111111111111111111111111111',
  };

  it('keeps the configured D1 and OAuth KV IDs', () => {
    expect(productionResourceIds(valid)).toEqual({
      databaseId: '11111111-1111-4111-8111-111111111111',
      oauthKvId: '11111111111111111111111111111111',
    });
  });

  it.each<[keyof typeof valid, string | undefined]>([
    ['D1_DATABASE_ID', undefined],
    ['D1_DATABASE_ID', 'not-a-database-id'],
    ['D1_DATABASE_ID', '00000000-0000-0000-0000-000000000000'],
    ['OAUTH_KV_ID', undefined],
    ['OAUTH_KV_ID', 'not-a-namespace-id'],
    ['OAUTH_KV_ID', '00000000000000000000000000000000'],
  ])('rejects missing, malformed or placeholder %s before deployment', (name, value) => {
    expect(() => productionResourceIds({ ...valid, [name]: value })).toThrow(name);
  });
});
