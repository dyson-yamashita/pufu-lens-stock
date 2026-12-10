import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { cfBin, databaseArgs, projectRoot } from './cloudflare-build.ts';

const {
  values: { remote, 'persist-to': persistTo },
} = parseArgs({
  options: { remote: { type: 'boolean', default: false }, 'persist-to': { type: 'string' } },
});
const args = await databaseArgs(remote);
if (persistTo !== undefined) args.push('--persist-to', persistTo);
const output = execFileSync(process.execPath, [cfBin, 'd1', 'migrations', 'apply', ...args], {
  cwd: projectRoot,
  encoding: 'utf8',
  stdio: ['inherit', 'pipe', 'inherit'],
});
process.stdout.write(output);
// cf 1.0.0 can return exit code 0 even when individual migrations fail.
const migrations: unknown = JSON.parse(output);
if (!Array.isArray(migrations) || migrations.some((migration) => migration?.status !== '✅'))
  throw new Error('D1マイグレーションに失敗したため処理を停止します。');
