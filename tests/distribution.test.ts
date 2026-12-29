import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { build } from 'vite';
import { licenseFile, noticesPlugin } from '../scripts/notices-plugin';

it('ブラウザー配布物にライセンス全文とWASMの対応ソースを同梱する', async () => {
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'silent',
    plugins: [
      noticesPlugin(),
      {
        name: 'distribution-test',
        resolveId: (id) => (id === 'fixture' ? id : null),
        load: (id) =>
          id === 'fixture'
            ? "export {createElement} from 'react'; export {ArrowLeft} from 'lucide-react'; export {Resvg} from '@resvg/resvg-wasm';"
            : null,
      },
    ],
    build: {
      write: false,
      license: { fileName: licenseFile },
      rollupOptions: { input: 'fixture', preserveEntrySignatures: 'strict' },
    },
  });
  if (Array.isArray(result) || !('output' in result)) throw new Error('Expected one bundle');
  const notice = result.output.find((item) => item.fileName === 'licenses/THIRD_PARTY_NOTICES.txt');
  if (notice?.type !== 'asset') throw new Error('Missing license notices');
  for (const name of ['react', 'lucide-react', '@modelcontextprotocol/ext-apps']) {
    expect(notice.source).toContain(readFileSync(`node_modules/${name}/LICENSE`, 'utf8').trim());
  }
  expect(notice.source).toContain('Mozilla Public License Version 2.0');
  expect(notice.source).toContain('tiny-skia 0.10.0');
  expect(notice.source).toContain('Copyright (c) 2020 Yevhenii Reizner All rights reserved.');
  expect(notice.source).toContain('Copyright (c) HarfBuzz developers');
  expect(notice.source).toContain('resvg-js/tree/9ca058462ac529120c8cc84ddcd6fef644cc5406');
  expect(result.output.map((item) => item.fileName)).not.toContain(licenseFile);
});

it.each(['deepen-questions', 'support-pufu'])('単独配布する %s にBSDの全条件を含める', (name) => {
  expect(readFileSync(`skills/${name}/LICENSE`, 'utf8')).toBe(readFileSync('LICENSE', 'utf8'));
});
