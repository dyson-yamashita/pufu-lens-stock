# 配布物のライセンス / Distribution notices

独自コードは [BSD-3-Clause](../LICENSE) です。 [ブランド素材](../public/licenses/BRAND.txt)には別の条件があります。単独配布する [deepen-questions](../skills/deepen-questions/LICENSE) と [support-pufu](../skills/support-pufu/LICENSE) にもBSD全文を同梱します。

## ブラウザー向け配布物

`pnpm run build` と `pnpm run build:production` で、[ビルド処理](../scripts/notices-plugin.ts)がViteのクライアント依存一覧とesbuildのMCPビューアー入力を使い、`/licenses/THIRD_PARTY_NOTICES.txt` を生成します。生成先は `.cloudflare/output/v1/workers/default/assets/licenses/` です。Web配布時は `licenses/` と `fonts/` を一緒に保持します。

- [Pufu editor](../public/licenses/pufu-editor.txt) と [MCP Apps SDK](../public/licenses/mcp-apps.txt) は個別の表示も維持します。
- Noto Sans CJK JP は [SIL OFL 1.1](../public/fonts/OFL.txt) です。[加工内容](../public/fonts/README.md)を参照してください。
- [resvg-js 2.6.2 のソース](https://github.com/thx/resvg-js/tree/9ca058462ac529120c8cc84ddcd6fef644cc5406)（[MPL-2.0](MPL-2.0.txt)）に対応する `@resvg/resvg-wasm` のWASMをそのまま配布します。[Rust依存の許諾文](resvg-wasm-2.6.2.txt)には配布バイナリのSHA-256と、埋め込まれたソースパスから確認した版を記載しています。上流のリリースにCargo.lockは含まれないため、依存宣言から補った参考版は分けて掲載しています。
- [use-composed-ref 1.4.0](https://github.com/Andarist/use-composed-ref/tree/ea2c9d969f2f90a349f4c99338b806423824cea2) はパッケージにMIT指定のみがあり、[標準の許諾文](use-composed-ref.txt)を補っています。
- [アイコンの出典と許諾文](icons.txt)はLucideのFeather由来部分と、エディターがreact-icons経由で使う4セット分です。

依存更新時はビルド出力と各提供元の条件を照合します。許諾文の欠落はビルドで検出しますが、パッケージに内包された素材、バージョン変更に伴うソース提供先やライセンス変更も手動で確認してください。サーバー専用依存や開発ツールはWeb向け一覧の対象外です。

## 開発ツールとパッチ

- [Superpowers](../.agents/SUPERPOWERS-LICENSE) と [Cloudflare security-audit](../.agents/SECURITY-AUDIT-LICENSE)
- [Miniflare](../patches/LICENSE-MIT)、[Workers OAuth Provider](../patches/workers-oauth-provider-LICENSE)、[Quint](../patches/quint-LICENSE) の[パッチと適用理由](../patches/README.md)

## Redistribution

Keep the root BSD license, [brand terms](../public/licenses/BRAND.txt), generated third-party notices and the entire web build's `licenses/` and `fonts/` directories together. The notices cover the browser app and MCP viewer. The original source of the bundled MPL-2.0 component is [resvg-js 2.6.2](https://github.com/thx/resvg-js/tree/9ca058462ac529120c8cc84ddcd6fef644cc5406). Review embedded assets and any additional server or development dependencies separately when redistributing them.
