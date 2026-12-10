import { withHtmlReport } from './report.ts';
import { checkLedger } from './check.ts';
import { parseArgs } from 'node:util';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { assertRunReport, executionMode, selectScenarios, shardScenarios } from './policy.ts';
import { command, e2eBin, repo, withRuntime, workspace } from './runtime.ts';

const { values } = parseArgs({
  options: {
    mode: { type: 'string' },
    target: { type: 'string' },
    scenario: { type: 'string' },
    shard: { type: 'string' },
    related: { type: 'boolean' },
    base: { type: 'string', default: 'origin/main' },
    help: { type: 'boolean', default: false },
  },
});
if (values.help) {
  console.log(`pnpm e2e:ci [--target desktop|phone] [--scenario ID] [--shard N/TOTAL]
pnpm e2e:related [--base origin/main] [--target desktop|phone]
pnpm e2e:record --scenario ID --target desktop|phone
pnpm e2e:bootstrap --scenario ID --target desktop|phone

  e2e:check    台帳と全ターゲットのシナリオを照合。ブラウザー不要。
  e2e:related  比較元と作業ツリーの差分から選択。共通コードの変更は全件。
  e2e:ci       実ブラウザーで検証。AI呼出しなし。
  e2e:record   ローカルで認証済みCodexを使用して操作を記録。
  e2e:bootstrap  ローカルで初期操作を記録。AI呼出しなし。`);
  process.exit(0);
}
const mode = executionMode(values.mode, process.env.CI);
const targets = values.target ? [values.target] : ['desktop', 'phone'];
if (targets.some((target) => !['desktop', 'phone'].includes(target)))
  throw new Error('不明なE2Eターゲットです。');
const ledger = await checkLedger();
const assigned = shardScenarios(ledger, values.shard);
let selected = ledger.map(({ id }) => id);
if (values.related) {
  if (!values.base || !/^[A-Za-z0-9_./-]+$/.test(values.base) || values.base.startsWith('-'))
    throw new Error('不明な比較元です。');
  const base = execFileSync('git', ['merge-base', values.base, 'HEAD'], {
    cwd: repo,
    encoding: 'utf8',
  }).trim();
  const paths = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', base], {
    cwd: repo,
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean);
  paths.push(
    ...execFileSync('git', ['ls-files', '--others', '--exclude-standard', '-z'], {
      cwd: repo,
      encoding: 'utf8',
    })
      .split('\0')
      .filter(Boolean),
  );
  selected = selectScenarios(ledger, paths);
}
if (values.scenario) {
  if (!selected.includes(values.scenario)) throw new Error('選択対象にないシナリオです。');
  selected = [values.scenario];
}
selected = selected.filter((id) => assigned.includes(id));
if (!selected.length) {
  console.log('選択条件に対応するE2Eはありません。未実行（合格とは扱いません）。');
} else {
  const output = join(workspace, '.e2e/runs', randomUUID());
  const context: { mode: string; selected: string[]; targets: string[]; url?: string } = {
    mode,
    selected,
    targets,
  };
  await withHtmlReport(output, context, async () => {
    await withRuntime(mode, async (url, env) => {
      context.url = url;
      const runnerEnv = { ...env, PUFU_E2E_OUTPUT: output };
      const args = [
        e2eBin,
        'run',
        '--config',
        'e2e.config.ts',
        '--target',
        targets.join(','),
        '--grep',
        `^(${selected.join('|')}) `,
      ];
      console.log(
        `E2E mode=${mode}, shard=${values.shard ?? 'all'}, scenarios=${selected.join(',')}, targets=${targets.join(',')}`,
      );
      const log = await command(args, runnerEnv, workspace);
      console.log(log);
      const report = JSON.parse(await readFile(join(output, 'report.json'), 'utf8'));
      assertRunReport(report, selected, targets, mode);
      console.log('E2E report:', report.run.status, report.run.summary);
    });
  });
}
