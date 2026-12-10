import { readFile, readdir } from 'node:fs/promises';
import { expect, it } from 'vitest';
import ts from 'typescript';
import { en } from '../src/i18n/locales/en';
import { ja } from '../src/i18n/locales/ja';
import { errorKeys } from '../src/i18n/locales/error-keys';

it('all application message IDs and error mappings have matching Japanese/English interpolation contracts', async () => {
  const japanese: Record<string, string> = ja;
  const english: Record<string, string> = en;
  const keys = new Set(Object.values(errorKeys));
  // The standalone MCP viewer has separate shared locale catalogs and tests.
  const files = (await readdir(new URL('../src/', import.meta.url), { recursive: true })).filter(
    (file) => /\.tsx?$/.test(file) && !file.startsWith('mcp-pufu-viewer/'),
  );
  for (const file of files) {
    const source = ts.createSourceFile(
      file,
      await readFile(new URL(`../src/${file}`, import.meta.url), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    const visit = (node: ts.Node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        ['t', 'text'].includes(node.expression.text) &&
        node.arguments[0] &&
        ts.isStringLiteral(node.arguments[0])
      )
        keys.add(node.arguments[0].text);
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  for (const key of keys) {
    expect(Object.hasOwn(japanese, key), `Japanese: ${key}`).toBe(true);
    expect(Object.hasOwn(english, key), `English: ${key}`).toBe(true);
    expect(english[key], key).not.toMatch(/[ぁ-んァ-ヶ一-龯]/);
    const placeholders = (value: string) =>
      [...value.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort();
    expect(placeholders(english[key]), key).toEqual(placeholders(japanese[key]));
  }
});
