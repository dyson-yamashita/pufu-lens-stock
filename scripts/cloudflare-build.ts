import { readBuildOutput } from '@cloudflare/build-output-utils';
import { fileURLToPath } from 'node:url';
import { localDatabaseId, productionAppUrl, productionResourceIds } from './production-config.ts';

export const projectRoot = fileURLToPath(new URL('../', import.meta.url));
export const cfBin = fileURLToPath(new URL('../node_modules/cf/bin/cf', import.meta.url));

export async function productionBuild() {
  const { rootConfig, workers } = await readBuildOutput(projectRoot);
  const main = workers.default;
  const metrics = workers['pufu-lens-trial-metrics'];
  const pdf = workers['pufu-lens-pdf-parser'];
  if (
    rootConfig.buildContext.mode !== 'prod' ||
    rootConfig.buildContext.isPreview ||
    main.config.name !== 'pufu-lens-stock' ||
    pdf?.config.name !== 'pufu-lens-pdf-parser' ||
    !main.assetsDir ||
    !main.bundleDir ||
    metrics?.config.name !== 'pufu-lens-trial-metrics' ||
    !metrics.bundleDir ||
    !pdf.bundleDir
  )
    throw new Error('先に pnpm run build:production で本番用の3つのWorkerをビルドしてください。');

  const { APP_URL, DB, OAUTH_KV } = main.config.env ?? {};
  const appUrl = productionAppUrl(APP_URL?.type === 'text' ? APP_URL.value : undefined);
  const { databaseId } = productionResourceIds({
    D1_DATABASE_ID: DB?.type === 'd1' ? DB.id : undefined,
    OAUTH_KV_ID: OAUTH_KV?.type === 'kv' ? OAUTH_KV.id : undefined,
  });
  return { main: { ...main, assetsDir: main.assetsDir }, pdf, metrics, appUrl, databaseId };
}

export async function databaseArgs(remote: boolean) {
  return remote ? [(await productionBuild()).databaseId] : [localDatabaseId, '--local'];
}
