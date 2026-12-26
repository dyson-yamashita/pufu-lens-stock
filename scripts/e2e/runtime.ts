import { spawn, type ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';
import { cp, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { transform } from 'esbuild';
import { readBuildOutput } from '@cloudflare/build-output-utils';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { runnerEnvironment, type E2EMode } from './policy.ts';

export const repo = resolve(import.meta.dirname, '../..');
export const workspace = join(repo, 'packages/e2e');
export const e2eBin = join(workspace, 'node_modules/e2e/dist/cli/bin.js');
const owned = new Set<ChildProcess>();
let interrupted = false;
function checkInterrupted() {
  if (interrupted) throw new Error('E2Eを中断しました。');
}
export function child(
  args: string[],
  env: NodeJS.ProcessEnv,
  cwd = repo,
  log?: (text: string) => void,
): ChildProcess {
  checkInterrupted();
  const proc = spawn(process.execPath, args, {
    cwd,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
  });
  owned.add(proc);
  for (const stream of [proc.stdout, proc.stderr])
    stream?.on('data', (data: Buffer) => log?.(data.toString()));
  return proc;
}
export async function stop(proc: ChildProcess) {
  const kill = async (signal: NodeJS.Signals) => {
    for (const retry of [true, false]) {
      try {
        if (process.platform === 'win32') proc.kill(signal);
        else if (proc.pid) process.kill(-proc.pid, signal);
        return;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code === 'ESRCH') return;
        // macOS can report EPERM for a group while exited children are being reaped.
        const exited = proc.exitCode !== null || proc.signalCode !== null;
        if (!retry || !exited || process.platform !== 'darwin' || code !== 'EPERM') throw error;
        await delay(100);
      }
    }
  };
  // リーダーが先に終了していても、所有グループの子孫を残さない。
  const running = proc.exitCode === null && proc.signalCode === null && !!proc.pid;
  const closed = running
    ? new Promise<void>((done) => proc.once('close', () => done()))
    : Promise.resolve();
  await kill('SIGTERM');
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    closed,
    new Promise<void>((done) => {
      timer = setTimeout(done, 3000);
    }),
  ]);
  if (timer) clearTimeout(timer);
  await kill('SIGKILL');
  owned.delete(proc);
}
export async function command(args: string[], env: NodeJS.ProcessEnv, cwd = repo): Promise<string> {
  let output = '',
    overflow = false,
    timedOut = false;
  const proc = child(args, env, cwd, (text) => {
    output += text;
    if (output.length > 4 * 1024 * 1024) {
      overflow = true;
      output = output.slice(-6000);
      void stop(proc);
    }
  });
  const timer = setTimeout(
    () => {
      timedOut = true;
      void stop(proc);
    },
    10 * 60 * 1000,
  );
  try {
    const code = await new Promise<number | null>((done, reject) => {
      proc.once('error', reject);
      proc.once('close', done);
    });
    checkInterrupted();
    if (code !== 0 || overflow || timedOut)
      throw new Error(
        `E2Eコマンド失敗（exit=${code}, timeout=${timedOut}, overflow=${overflow}）\n${output.slice(-6000)}`,
      );
    return output;
  } finally {
    clearTimeout(timer);
    await stop(proc);
  }
}
export async function withRuntime<T>(
  mode: E2EMode,
  run: (url: string, env: NodeJS.ProcessEnv) => Promise<T>,
): Promise<T> {
  const env = runnerEnvironment(process.env, mode);
  const scratch = await mkdtemp(join(await realpath(tmpdir()), 'pufu-e2e-'));
  interrupted = false;
  let server: ChildProcess | undefined;
  const onSignal = () => {
    interrupted = true;
    process.exitCode = 130;
    for (const proc of owned) void stop(proc);
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  try {
    console.log('E2E用アプリをビルドします。');
    const vite = join(repo, 'node_modules/vite/bin/vite.js');
    await command([vite, 'build', '--mode', 'e2e'], env);
    const portServer = createServer();
    await new Promise<void>((done, reject) => {
      portServer.once('error', reject);
      portServer.listen(0, '127.0.0.1', done);
    });
    const address = portServer.address();
    if (!address || typeof address === 'string')
      throw new Error('ローカルポートを確保できません。');
    const port = address.port;
    await new Promise<void>((done) => portServer.close(() => done()));
    const url = `http://127.0.0.1:${port}`;
    // The test entrypoint and dummy bindings only exist in this disposable build copy.
    await cp(join(repo, '.cloudflare/output'), join(scratch, '.cloudflare/output'), {
      recursive: true,
    });
    const { workers } = await readBuildOutput(scratch);
    const { bundleDir, config, configPath } = workers.default;
    if (!bundleDir || !config.manifest) throw new Error('E2E用のWorkerビルドが見つかりません。');
    const { manifest } = config;
    const workerDir = bundleDir;
    const network = await transform(
      await readFile(join(workspace, 'src/article-network.ts'), 'utf8'),
      { loader: 'ts', format: 'esm', target: 'es2022' },
    );
    await writeFile(join(workerDir, 'article-network.mjs'), network.code);
    await writeFile(
      join(workerDir, 'e2e-entry.mjs'),
      `
import { handleArticleControl } from './article-network.mjs';
import worker, { ArticleWorkflow, MemoryWorkflow } from ${JSON.stringify('./' + manifest.mainModule)};
export { ArticleWorkflow, MemoryWorkflow };
export default { ...worker, async fetch(request, env, ctx) {
  const url = new URL(request.url);
  // Only in the disposable loopback Worker. Never accepts an existing user ID.
  if(url.pathname==='/api/__e2e__/second-account'){
    if(url.hostname!=='127.0.0.1'||request.method!=='POST'||request.headers.get('Origin')!==url.origin)
      return new Response(null,{status:403});
    const id=crypto.randomUUID();
    const token=crypto.randomUUID();
    const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
    await env.DB.batch([
      env.DB.prepare("INSERT INTO users(id,google_sub,name,onboarding_completed_at) VALUES(?,?,'切替テスト',?)").bind(id,id,new Date().toISOString()),
      env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").bind("saved:"+key,id,new Date(Date.now()+3600000).toISOString()),
      env.DB.prepare("INSERT INTO projects(id,user_id,name) VALUES(?,?,'切替先専用')").bind(crypto.randomUUID(),id),
    ]);
    return new Response(null,{status:204,headers:{'Set-Cookie':'stock_accounts='+token+'; Path=/; HttpOnly; SameSite=Lax'}});
  }
  if (url.pathname === '/api/__e2e__/scheduled') {
    if (url.hostname !== '127.0.0.1' || request.method !== 'POST')
      return new Response(null, { status: 405 });
    const scheduledTime = Number(url.searchParams.get('time'));
    if (!Number.isSafeInteger(scheduledTime) || scheduledTime <= 0)
      return new Response(null, { status: 400 });
    const pending = [];
    worker.scheduled({ scheduledTime, cron: '', noRetry() {} }, env, {
      waitUntil(task) { pending.push(task); },
    });
    await Promise.all(pending);
    return new Response(null, { status: 204 });
  }
  return handleArticleControl(request) ?? worker.fetch(request, env, ctx);
} };
`,
    );
    const variables = {
      APP_URL: url,
      LOCAL_DEMO_ENABLED: 'true',
      AI_MODEL: 'e2e-no-ai',
      // 同じデモ利用者の枠をシナリオ間で使い切らないようにする。
      AI_MEMORY_DAILY_LIMIT: '200',
    };
    await writeFile(
      configPath,
      JSON.stringify({
        ...config,
        assets: { ...config.assets, notFoundHandling: 'single-page-application' },
        env: {
          ...Object.fromEntries(
            Object.entries(config.env ?? {}).filter(([, binding]) => binding.type !== 'secret'),
          ),
          ...Object.fromEntries(
            Object.entries(variables).map(([key, value]) => [key, { type: 'text', value }]),
          ),
        },
        manifest: {
          ...manifest,
          mainModule: 'e2e-entry.mjs',
          modules: {
            ...manifest.modules,
            'e2e-entry.mjs': { type: 'esm' },
            'article-network.mjs': { type: 'esm' },
          },
        },
      }),
    );
    await command(
      [join(repo, 'scripts/migrate-d1.ts'), '--persist-to', join(scratch, '.cloudflare/state')],
      env,
    );
    let log = '';
    server = child(
      [
        vite,
        'preview',
        scratch,
        '--config',
        join(repo, 'vite.config.ts'),
        '--mode',
        'e2e',
        '--host',
        '127.0.0.1',
        '--port',
        String(port),
        '--strictPort',
      ],
      env,
      repo,
      (text) => {
        log = (log + text).slice(-16000);
      },
    );
    const deadline = Date.now() + 60000;
    let ready = false;
    while (Date.now() < deadline) {
      checkInterrupted();
      if (server.exitCode !== null || server.signalCode !== null)
        throw new Error(`E2Eサーバーの起動に失敗しました。\n${log}`);
      try {
        const response = await fetch(`${url}/api/config`, { signal: AbortSignal.timeout(1500) });
        const config = (await response.json()) as { demo?: boolean; appUrl?: string };
        if (response.ok && config.demo === true && config.appUrl === url) {
          ready = true;
          break;
        }
      } catch {
        /* 起動完了まで待つ。 */
      }
      await delay(100);
    }
    if (!ready) throw new Error(`E2Eサーバーが起動しませんでした。\n${log}`);
    return await run(url, { ...env, PUFU_E2E_URL: url });
  } finally {
    try {
      await Promise.all([...owned].map(stop));
    } finally {
      process.removeListener('SIGINT', onSignal);
      process.removeListener('SIGTERM', onSignal);
      await rm(scratch, { recursive: true, force: true });
    }
  }
}
