import { parseArgs } from 'node:util';
import { execFileSync } from 'node:child_process';
import { cfBin, databaseArgs, projectRoot } from './cloudflare-build.ts';

// Operator-only CLI. Never load it into a Worker, browser bundle or MCP tool.
const { values } = parseArgs({
  options: {
    remote: { type: 'boolean', default: false },
    limit: { type: 'string', default: '20' },
  },
});
if (!/^(?:[1-9]|[1-9][0-9]|100)$/.test(values.limit!)) throw new Error('limitは1〜100です。');
const columns =
  'id,screen,category,status,hold_reason,title,summary,reproduction_steps,expected_behavior,actual_behavior,conversation,reasons,round,created_at,updated_at';
const sql = `SELECT ${columns} FROM usability_feedback WHERE review_status='unreviewed' ORDER BY created_at ASC LIMIT ${Number(values.limit)}`;
const args = [
  cfBin,
  'd1',
  values.remote ? 'query' : 'raw',
  ...(await databaseArgs(values.remote)),
  '--sql',
  sql,
];
const output = execFileSync(process.execPath, args, {
  cwd: projectRoot,
  encoding: 'utf8',
  maxBuffer: 2 * 1024 * 1024,
  timeout: 30000,
});
const results = JSON.parse(output) as { success: boolean }[];
if (results.length !== 1 || results[0]?.success !== true)
  throw new Error('D1からの読み取りに失敗しました。');
if (values.remote) {
  process.stdout.write(output);
} else {
  type QueryResult = { success: boolean; results: { columns: string[]; rows: unknown[][] } };
  console.log(
    JSON.stringify(
      (results as QueryResult[]).map(({ results, ...metadata }) => ({
        ...metadata,
        results: results.rows.map((row) =>
          Object.fromEntries(results.columns.map((key, index) => [key, row[index]])),
        ),
      })),
      null,
      2,
    ),
  );
}
