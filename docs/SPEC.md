# 外部連携と本番運用

利用者向けの操作は [Pufu Lens マニュアル](https://pufu-lens.dev/manual) を参照してください。認証を含むAPIの入口は [API登録](../server/api/app.ts)、外部MCPの入力・出力は接続先の `tools/list` で確認できます。

## ローカルでWorkers AIを使う

WranglerでCloudflareにログインし、[設定例](../.dev.vars.example) の `WORKERS_AI_ENABLED=true` を設定して再起動します。要約・問い・メモリには [JSON Mode](https://developers.cloudflare.com/workers-ai/features/json-mode/) 対応モデルを選びます。AIに渡す資料はCloudflareへ送信され、利用量に応じて課金されます。

同じWi-Fiの端末でデモを使う場合は、設定例の `LOCAL_DEMO_LAN_ORIGIN` に開発機のLANアドレスを指定し、`pnpm dev:lan` で起動します。端末からそのURLを開きます。

## Google認証

Google Auth Platformのウェブアプリ用OAuthクライアントに `<APP_URL>/api/auth/google/callback` を登録します。ローカルは `http://localhost:5173`、本番は実際のHTTPSオリジンを使います。ローカルの `GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET` はGit管理外の設定、本番はWorker Secretsに入力します。

ホーム・プライバシーポリシー・規約には、本番オリジンの `/`・`/privacy`・`/terms` を登録します。承認済みドメインとサポート窓口を同じ運用先に揃え、[Search Console](https://search.google.com/search-console) でドメイン所有権と審査担当アカウントの権限を確認します。審査前にログアウト状態で各URLを開き、JavaScriptを無効にしても本文が読めること、配信側のチャレンジで取得が遮られないことを確認します。[Googleの審査要件](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance)

## Cloudflareの本番設定

1. [Worker設定](../wrangler.jsonc) のD1、OAuth用KV、R2のバインディングに対応するリソースと、本番カスタムドメインを用意します。本文とメモリ履歴のR2バケットは公開アクセスを無効にします。
2. GitHubの `production` Environmentを `main` に限定します。[デプロイworkflow](../.github/workflows/cloudflare-deploy.yml) が参照するSecretsを登録し、Cloudflareトークンには対象アカウントの必要な権限だけを付けます。D1の移行には `D1: Edit` が必要です。
3. GitHub上で [mainルールセット](../.github/main-ruleset.json) を適用し、有効な `Check` がGitHub Actionsを提供元として登録されていることを確認します。リポジトリの設定ファイルはサーバー側の設定と照合します。
4. 通常は `main` のデプロイworkflowを使用します。ローカルで管理CLIを実行する場合も、対象環境の `APP_URL`、`D1_DATABASE_ID`、`OAUTH_KV_ID` を設定した `pnpm build:production` が作る `dist/pufu_lens_stock/wrangler.json` を使います。手動復旧は他の配備と時間をずらします。ブラウザー資産の旧版保持は通常の前進デプロイが対象です。ロールバック、エッジの伝播、旧クライアントとのAPI互換性はリリースごとに確認します。

## MCP連携（ChatGPTなど）

[外部連携の画面](https://pufu-lens.dev/manual) の案内に従い、`<APP_URL>/mcp` を登録して必要な権限とプロジェクトを選びます。接続設定や使用言語を更新したあと、ツール説明をキャッシュするクライアントでは再読み込みが必要です。[配布スキル](../skills/README.md)

意味検索を運用する際は、埋め込みモデルに合う次元・距離指標でVectorizeを事前に作成し、開発時は[設定例](../.dev.vars.example)、本番はEnvironmentのVariableに `VECTORIZE_INDEX_NAME` を設定します。実Cloudflareへの接続と課金を伴います。取り込み中やキーワードへの切り替え時は応答の検索メタデータを確認します。[検索の実装](../server/infrastructure/ai/search-ai.ts)

## X連携

トークン登録の準備には、運営者がWorker Secretに独立した `INTEGRATION_ENCRYPTION_KEY` を設定します。[設定例](../.dev.vars.example) を参照し、開発と本番の鍵を分けます。鍵を交換すると旧鍵で暗号化した資格情報の再登録が必要です。トークンの契約、閲覧権限、失効はX側で確認します。

## iOSショートカット

アプリの連携画面が、送信先のURL、保存先、JSONの設定例を表示します。トークンは端末ごとに必要な範囲で発行し、安全な場所に保管してください。通信の結果が不明な保存を再送するときは、同じ内容に同じ `Idempotency-Key` を使います。[ショートカットの操作手順](https://pufu-lens.dev/manual)
