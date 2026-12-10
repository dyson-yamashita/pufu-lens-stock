import { announcementRegistrationSql } from './announcement-input.ts';
import { parseArgs } from 'node:util';
import { spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { announcementSchema } from '../shared/announcements.ts';
import { databaseArgs, projectRoot } from './cloudflare-build.ts';

// Operator-only: this command has no browser/API/MCP entry point.
const { values } = parseArgs({
  options: {
    file: { type: 'string' },
    remote: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
  },
});
if (!values.file) throw new Error('--fileで登録内容のJSONを指定してください。');
if (statSync(values.file).size > 65536) throw new Error('JSONは64KiB以内です。');
const item = announcementSchema.parse(JSON.parse(readFileSync(values.file, 'utf8')));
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
  const args = await databaseArgs(values.remote);
  // Read SQL from stdin so unpublished text stays out of the OS argument list.
  const query = `
    import { readFileSync } from 'node:fs';
    import { runMain } from 'cf';
    await runMain(['d1', 'raw', ...process.argv.slice(1), '--sql', readFileSync(0, 'utf8')]);
  `;
  const result = spawnSync(
    process.execPath,
    ['--input-type=module', '--eval', query, '--', ...args],
    {
      cwd: projectRoot,
      env: { ...process.env, CF_SEND_TELEMETRY: 'false' },
      input: announcementRegistrationSql(item),
      encoding: 'utf8',
      timeout: 30000,
    },
  );
  const results: unknown = result.status === 0 ? JSON.parse(result.stdout) : null;
  if (!Array.isArray(results) || results.length !== 1 || results[0]?.success !== true)
    throw new Error(
      'D1へのお知らせ登録に失敗しました。接続先・認証・マイグレーションを確認してください。',
    );
  process.stdout.write(result.stdout);
}
