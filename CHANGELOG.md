# Changelog

[リリース手順 / Release procedure](docs/RELEASING.md) · [GitHub Releases](https://github.com/dyson-yamashita/pufu-lens-stock/releases)

## Unreleased

### Added

- [英語README](README.en.md)と[Cloudflareでの初回構築手順](docs/SELF_HOSTING.md)を追加しました。
  Added an English README and instructions for a new Cloudflare installation.
- Webビルドに第三者の許諾文とWASMのソース案内を収録し、単独配布スキルにBSD全文を同梱しました。[ブランド素材の利用条件](public/licenses/BRAND.txt)も明記しました。
  Web builds include third-party notices and a source link for the WASM component. Standalone skills include the BSD license. Brand asset terms are now explicit.

### Changed

- 本体Workerのカスタムドメインに `APP_URL` のホスト名を使います。更新前に対象ゾーンとホスト名を確認してください。公式環境と同じURLを使い続ける場合、設定変更は不要です。
  The main Worker now uses the hostname in `APP_URL`. Verify the target zone and hostname before deploying. Existing installations using the official origin need no configuration change.

### Security

- [CVE-2026-143945](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability) の修正を含む Node.js 26.15.1 を、ローカル開発で使う26系の最低版にしました。24系の最低版は24.22.0のままです。
  Local development on Node.js 26 requires 26.15.1 or later to address CVE-2026-143945. The minimum for Node.js 24 remains 24.22.0.
