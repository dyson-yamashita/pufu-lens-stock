# Cloudflareでの初回構築

[English instructions](#first-deployment-on-cloudflare) · [既存環境の更新](SPEC.md#cloudflareの本番設定)

手元で試すだけなら [ローカルデモ](../README.md#ローカルで試す) を利用してください。以下は自分のドメインでサービスを公開する管理者向けです。**新規構築は既存の同名リソースがないアカウントで行ってください。** Worker名、Workflow名、バケット名は固定です。同じアカウントでドメインだけを変えても環境は分離されません。

## 1. アカウントと公開内容を確認する

- Cloudflareの有効なゾーン、未使用のホスト名、Workers、D1、KV、R2、Workflows、Workers AI、Browser Renderingを利用できる契約を用意します。利用量やプランに応じて費用が発生します。[料金](https://developers.cloudflare.com/workers/platform/pricing/)と[アプリの利用上限](SPEC.md#利用量制限)を確認してください。
- 公式サービスとの混同を避け、独自運営であることを明示します。[ブランド条件](../public/licenses/BRAND.txt)を確認し、公開前に [FAQ日本語版](../shared/locales/faq-ja.ts)・[英語版](../shared/locales/faq-en.ts)の問い合わせ先、[規約とプライバシー表示](../src/features/legal/LegalPage.tsx)・[英語版](../src/i18n/locales/legal-en.ts)、Google同意画面を自分の運用に合わせます。[配布スキル](../shared/skills.ts)は既定で上流リポジトリを参照します。
- READMEのNode.js・pnpmを用意し、リポジトリ直下で次を実行します。Cloudflareのログイン先とアカウントIDを確認します。D1の編集、Workerのバージョン参照・配備、対象ゾーンのドメイン・Route管理、各リソースの作成・接続権限が必要です。

```sh
pnpm install --frozen-lockfile
pnpm exec cf auth login
export CLOUDFLARE_ACCOUNT_ID='自分のアカウントID'
pnpm exec cf d1 create --name stock-db
pnpm exec cf kv namespaces create --title production-OAUTH_KV
pnpm exec cf r2 buckets create --name pufu-lens-stock-content
pnpm exec cf r2 buckets create --name pufu-lens-memory-history
```

両バケットは非公開にします。返されたD1のUUIDとKVのIDを控えます。途中で止まった場合は作成済みのリソースを確認し、この手順で作ったものだけを再利用します。

## 2. 最初の配信先と認証を準備する

1. Cloudflareの **Workers & Pages** から新規の `pufu-lens-stock` を作成します。次のメンテナンス用コードをデプロイして、単一のバージョンに100%配信します。既存Workerには実行しないでください。
2. **Settings → Domains & Routes** で `workers.dev` とプレビューURLを無効にし、**Add → Custom Domain** から自分のホスト名を追加します。例は `lens.example.org` です。HTTPSで503が返るまで待ちます。これで[計測用Route](TRIAL_METRICS.md)に必要なプロキシ済みホストと、[旧アセット保持処理](../scripts/retain-assets.ts)が参照する配信中の初版が揃います。初版にリリース目録は不要です。
3. [Google認証](SPEC.md#google認証)のWebクライアントを作成します。リダイレクトURIは自分の `https://lens.example.org/api/auth/google/callback` に置き換えます。本体Workerの **Settings → Variables and Secrets** で `GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET` をSecretとして登録し、変更を配備します。PDF・計測Workerには登録しません。

```js
export default {
  fetch() {
    return new Response('Maintenance', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  },
};
```

## 3. ビルドを確認してから配備する

例の値はすべて自分のものに置き換えます。シェルの環境変数を使います。`.dev.vars` はローカル専用です。計測は停止状態にし、任意のVectorizeは未設定で始めます。

```sh
export APP_URL='https://lens.example.org'
export D1_DATABASE_ID='作成したD1のUUID'
export OAUTH_KV_ID='作成したKVの32桁ID'
export TRIAL_METRICS_ENABLED=false
unset VECTORIZE_INDEX_NAME
pnpm run build:production
pnpm exec cf deploy --prebuilt --worker pufu-lens-pdf-parser --dry-run
pnpm exec cf deploy --prebuilt --worker pufu-lens-trial-metrics --dry-run
pnpm exec cf deploy --prebuilt --worker pufu-lens-stock --dry-run
```

ドライランの `APP_URL` とDB・KVのIDを照合します。アカウントはダッシュボードと `CLOUDFLARE_ACCOUNT_ID` で確認します。`.cloudflare/output/v1/workers/` の下にある `default/worker.config.json` の `domains` と `pufu-lens-trial-metrics/worker.config.json` の `triggers` が自分のホストを指すことを確認してください。次の2コマンドは実際のDBを更新し、PDF・計測・本体の順で公開します。エラー時は次に進まず、失敗原因を確認します。配備に失敗してもDBの変更は残ります。

```sh
pnpm run db:migrate:production && pnpm run deploy:workers
```

公開後はトップ、`/api/config` の `demo: false`、未ログインでの非公開APIの拒否、Googleログイン、テキスト保存、`/licenses/THIRD_PARTY_NOTICES.txt` を確認します。計測停止中も専用Routeが `/api/trial-metrics` に404を返すことを確認します。必要に応じて[X連携](SPEC.md#x連携の管理者設定)、[通知](ANNOUNCEMENTS.md)、[意味検索](SPEC.md#管理者の準備)を設定します。

更新時はステップ3から実行し、設定済みの計測・検索の値を維持します。初版を再配備すると旧アセットの参照が失われます。上流のGitHub Actionsはforkからデプロイしません。

## First deployment on Cloudflare

Use the [local demo](../README.en.md#run-locally) to try the app without a Cloudflare account. Deployment publishes a service and can incur [usage charges](https://developers.cloudflare.com/workers/platform/pricing/).

1. Use an active Cloudflare zone and a new hostname. Worker, Workflow and R2 names are fixed. **Use an account without any conflicting resources.** A different hostname alone does not isolate a second instance. Enable Workers, D1, KV, private R2, Workflows, Workers AI and Browser Rendering. You need permission to create and bind these resources, read Worker versions, run D1 migrations, deploy Workers and manage the zone's domains and routes.
2. Identify yourself as the independent operator. Review the [brand terms](../public/licenses/BRAND.txt), replace the official contact in both [Japanese](../shared/locales/faq-ja.ts) and [English](../shared/locales/faq-en.ts), and adapt the [policies](../src/features/legal/LegalPage.tsx), [translations](../src/i18n/locales/legal-en.ts) and Google consent screen. The [skills link](../shared/skills.ts) points to upstream by default.
3. Use the Node.js and pnpm versions in the README. Run the shell block in step 1 above from the repository root, substituting your Cloudflare account ID. Record the D1 UUID and KV namespace ID. Keep both buckets private.
4. In **Workers & Pages**, create a new Worker named `pufu-lens-stock` with the maintenance code in step 2. Deploy a single version at 100% traffic. Disable workers.dev and preview URLs. Under **Settings → Domains & Routes → Add → Custom Domain**, attach your hostname and wait for HTTPS to return 503. This supplies the proxied hostname required by the metrics route and the active version required by asset retention. Never replace a running installation with this placeholder.
5. Create a Google OAuth web client for your own origin with redirect URI `https://YOUR_HOST/api/auth/google/callback`. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as encrypted secrets under **Settings → Variables and Secrets** on the main Worker only. Deploy the settings.
6. Run the build and three dry runs in step 3 above with your own HTTPS origin, D1 UUID and 32-character KV ID. Match `CLOUDFLARE_ACCOUNT_ID` against the dashboard and check the dry-run origin, DB and KV IDs. Under `.cloudflare/output/v1/workers/`, check `domains` in `default/worker.config.json` and `triggers` in `pufu-lens-trial-metrics/worker.config.json` before migrating or deploying. The real commands change D1 and publish the PDF, metrics and main Workers in that order. Stop on errors. A failed deployment does not undo migrations.
7. Check the homepage, `demo: false` at `/api/config`, signed-out rejection on private endpoints, Google login, saving a note and `/licenses/THIRD_PARTY_NOTICES.txt`. With metrics disabled the dedicated route should return 404 for `/api/trial-metrics`. For updates repeat only step 3 of the Japanese guide, preserving any optional search and metrics settings. The upstream deployment workflow does not deploy forks.
