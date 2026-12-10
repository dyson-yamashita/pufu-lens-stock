# ブラウザーE2E

```sh
pnpm --filter @pufu-lens/e2e exec e2e-web install chromium --with-deps
pnpm run e2e:ci --help
pnpm run e2e:check
pnpm run e2e:ci
```

[シナリオ台帳](scenarios.json) に検証する利用者の操作と担当ソースを登録します。既存の記録が古い場合は、トレースが示す記録を外し、ローカルの `e2e:record` で同じ期待値を通して再記録します。記録時は操作目標とダミー画面のスナップショットを認証済みCodexモデルへ送信するため、モデル利用枠と通信が必要です。台帳の見積もり時間は、割当が偏ったときに成功ログを見て調整します。

同じチェックアウトでの実行はビルド先を共有するため、順番に行います。Chromiumの画面幅変更では実機Safariを検証できません。実ユーザーのデータや認証値はダミーのfixture・記録・トレースに含めません。

各実行が出力する `packages/e2e/.e2e/runs/<実行ID>/index.html` を開くと結果を確認できます。失敗を共有する場合は、相対リンク先を含めて実行フォルダーをコピーします。既存の結果からは `pnpm run e2e:report --run <実行ID>` で再生成できます。
