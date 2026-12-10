# 依存パッケージのパッチ

- Miniflareの同期RPCは、Cloudflare公式の[修正 #15552](https://github.com/cloudflare/workers-sdk/pull/15552)（`6f3d7b58b1f6cd036aca3e5946807bba37776065`）を取り込んでいます。古い要求の遅延した通知で次のD1呼出しの待機が早く解除される問題を防ぎます。[MITライセンス](LICENSE-MIT) · [回帰テスト](../tests/miniflare-sync.test.ts)
- workers-oauth-providerのログ出力は、認可・CIMD等の失敗を固定コードだけに絞り、任意入力や例外に含まれる個人情報の記録を防ぎます。[MITライセンス](workers-oauth-provider-LICENSE) · [回帰テスト](../tests/onboarding.test.ts)

上流が修正された依存パッケージに更新するときは、[パッチ登録](../pnpm-workspace.yaml) を外した構成で上記の回帰テストを確認します。
