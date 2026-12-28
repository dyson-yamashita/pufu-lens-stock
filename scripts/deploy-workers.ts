import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cfBin, productionBuild } from './cloudflare-build.ts';
import { activeRelease, stageRelease } from './retain-assets.ts';

const build = await productionBuild();
const output = await mkdtemp(join(tmpdir(), 'pufu-release-'));
try {
  await stageRelease(output, build, activeRelease(build.main.config.name));
  for (const worker of [build.pdf, build.metrics, build.main]) {
    execFileSync(
      process.execPath,
      [cfBin, 'deploy', '--prebuilt', '--worker', worker.config.name],
      {
        cwd: output,
        stdio: 'inherit',
      },
    );
  }
} finally {
  await rm(output, { recursive: true, force: true });
}
