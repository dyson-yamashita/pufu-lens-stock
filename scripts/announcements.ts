import { announcementRegistrationSql } from './announcement-input.ts';
import { parseArgs } from 'node:util';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { announcementSchema } from '../shared/announcements.ts';

// Operator-only: this command has no browser/API/MCP entry point.
const { values } = parseArgs({
  options: {
    file: { type: 'string' },
    remote: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
    example: { type: 'boolean', default: false },
  },
});
if (values.help) {
  console.log(`pnpm announcements:register --file <JSON> [--dry-run] [--remote]
  --dry-run  入力と公開・通知設定を検証し、DBに書き込まず表示
  --remote   ローカルの代わりに production ビルドの設定で本番D1を選択
  --example  DBに接続せず下書きの入力例を出力`);
  process.exit(0);
}
if (values.example) {
  const draft = announcementSchema.parse({
    id: 'example-draft',
    category: 'feature',
    publishedAt: null,
    notify: false,
    notifyAt: null,
    ja: { title: '見出し', summary: '短い案内', paragraphs: ['本文'] },
    en: { title: 'Heading', summary: 'Short summary', paragraphs: ['Body'] },
  });
  console.log(JSON.stringify(draft, null, 2));
  process.exit(0);
}
if (!values.file) throw new Error('--fileで登録内容のJSONを指定してください。');
if (statSync(values.file).size > 65536) throw new Error('JSONは64KiB以内です。');
const item = announcementSchema.parse(JSON.parse(readFileSync(values.file, 'utf8')));
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sql = announcementRegistrationSql(item);
console.log(
  JSON.stringify({
    target: values.remote ? 'production' : 'local',
    id: item.id,
    publishedAt: item.publishedAt,
    notify: item.notify,
    notifyAt: item.notifyAt,
    dryRun: values['dry-run'],
  }),
);
if (!values['dry-run']) {
  const temp = mkdtempSync(join(tmpdir(), 'pufu-announcement-'));
  try {
    const file = join(temp, 'announcement.sql');
    writeFileSync(file, sql, { mode: 0o600 });
    execFileSync(
      process.execPath,
      [
        resolve(root, 'node_modules/wrangler/bin/wrangler.js'),
        'd1',
        'execute',
        'stock-db',
        ...(values.remote
          ? [
              '--remote',
              '--env',
              'production',
              '--config',
              resolve(root, 'dist/pufu_lens_stock/wrangler.json'),
            ]
          : ['--local']),
        '--file',
        file,
      ],
      { cwd: root, stdio: 'inherit', timeout: 30000 },
    );
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
