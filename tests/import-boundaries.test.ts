import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

describe('application import boundaries', () => {
  it.each([
    ['shared/example.ts', "export * from '../server/env';", 'shared'],
    ['shared/example.ts', "export type T = import('../src/lib/api').ApiError;", 'shared'],
    ['src/lib/example.ts', "export const load = () => import('../../server/env');", 'runtime'],
    ['server/api/example.ts', "import '../../src/main.tsx';", 'runtime'],
    ['src/features/stocks/example.tsx', "export { default } from '../../app/App.tsx';", 'app'],
    ['server/example.ts', "import '../scripts/feedback-review.ts';", 'operator'],
    ['src/lib/example.ts', "import '../../shared/locale';", undefined],
    [
      'src/features/auth/HomeEntry.tsx',
      "export const load = () => import('../../app/App');",
      undefined,
    ],
  ])('%s with %s reports %s', async (filePath, code, expected) => {
    const [{ messages }] = await eslint.lintText(code, { filePath });
    expect(messages.map(({ ruleId, messageId }) => [ruleId, messageId])).toEqual(
      expected ? [['pufu/import-boundaries', expected]] : [],
    );
  });
});
