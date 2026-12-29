# Pufu Lens

[English](README.en.md) · [変更履歴](CHANGELOG.md) · [リリース手順](docs/RELEASING.md)

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-087EA4?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5851DB?logo=vite&logoColor=white)](https://vite.dev/)
[![Hono](https://img.shields.io/badge/Hono-AC3D00?logo=hono&logoColor=white)](https://hono.dev/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare%20Workers-B14500?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/workers/)
[![Cloudflare D1](https://img.shields.io/badge/Cloudflare%20D1-B14500?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/)
[![Cloudflare R2](https://img.shields.io/badge/Cloudflare%20R2-B14500?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/r2/)
[![Workers AI](https://img.shields.io/badge/Workers%20AI-B14500?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/workers-ai/)

記事やメモをプロジェクトごとに集め、AIの要約と問いで考えを深めるアプリです。関心や知識を「メモリ」に整理し、行動計画となる「プ譜（プロジェクト譜）」を作成・編集できます。

[Pufu Lens 公式サイト（pufu-lens.dev）](https://pufu-lens.dev/)

![プフィとプロジェクトのストック画面を描いたPufu Lensの紹介画像](docs/screenshots/readme-pufu-lens.png)

## ローカルで試す

**Node.js 24.22.0以上の24系（推奨）または26.12.0以上の26系 / pnpm 11.28.6** が必要です。Corepackを使う場合は、初回に `corepack enable` を実行します。

```sh
pnpm install --frozen-lockfile
pnpm run setup
pnpm run dev
```

[http://localhost:5173/](http://localhost:5173/) で「ローカルデモを開く」を選ぶと、Cloudflare・Googleの認証情報なしで試せます。AI未接続時は本文の抜粋や定型の案を使います。実際のAI生成を試す場合は、[Workers AIの設定と料金](docs/SPEC.md#ローカルでworkers-aiを使う)を確認してください。

## 基本の流れ

1. プロジェクトを作り、「記事をストック」からURLやテキストを保存します。
2. 要約と問いを確認し、自分の問いやメモを追加します。
3. 問いの詳細で「問いの解決を考える」から課題を入力し、「プ譜を作成」で計画を作ります。編集・振り返りは局面として保存できます。

通常利用はGoogleアカウントでログインし、初回登録を完了して始めます。詳しい操作はアプリ内の「ユーザーマニュアル」を参照してください。

プロジェクトは初期状態で非公開です。共有する場合は、[公開範囲と設定](docs/SPEC.md#プロジェクトの公開)を確認してください。

## 詳細ドキュメント

コードの入口と機能別フォルダの役割は[コードの読み方](docs/ARCHITECTURE.md)を参照してください。

| 内容                             | 参照先                                                                                                                 |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| プロダクトのビジョン             | [ビジョン](docs/VISION.md)                                                                                             |
| 機能・データ・API・利用上限      | [詳細仕様](docs/SPEC.md)                                                                                               |
| iPhone・MCP・Xとの連携           | [iOSショートカット](docs/SPEC.md#iosショートカット) / [MCP](docs/SPEC.md#mcp連携chatgptなど) / [X](docs/SPEC.md#x連携) |
| Codex CLI・Claude Code向けスキル | [配布スキル一覧](skills/README.md)                                                                                     |
| 開発環境・認証・AI設定           | [ローカル開発](docs/SPEC.md#ローカル開発)                                                                              |
| 本番環境の構築・デプロイ         | [初回構築](docs/SELF_HOSTING.md) / [既存環境の更新](docs/SPEC.md#cloudflareの本番設定)                                 |
| 開発・検証・E2E                  | [開発と検証](docs/SPEC.md#開発と検証) / [ブラウザーE2E](packages/e2e/README.md)                                        |
| Quintでの反例探索                | [モデル検査とVitestでの再生](docs/QUINT.md)                                                                            |
| 境界処理の形式検証               | [適用条件・検証対象・優先順位](docs/FORMAL_VERIFICATION.md) / [共通基盤・実行方法](formal/README.md)                   |
| 配色・レイアウト・画面設計       | [デザイン仕様](docs/DESIGN.md)                                                                                         |
| お知らせ・Push通知の運用         | [運用手順](docs/ANNOUNCEMENTS.md)                                                                                      |
| フィードバック保守               | [保守手順](docs/FEEDBACK.md)                                                                                           |
| ブランチ・PR・開発スキル         | [作業ルール](AGENTS.md)                                                                                                |

## ライセンス・商標

独自ソースコードと配布スキルは [BSD-3-Clause](LICENSE) です。[第三者ライセンスとソースの入手先](licenses/README.md)も確認してください。Webビルドには `/licenses/THIRD_PARTY_NOTICES.txt` を自動生成します。

プフィ、ロゴ、紹介画像は、改変版を含むアプリに同梱して利用・再配布できます。素材単体での利用・再配布や、公式と誤認させる利用には事前に別途許可が必要です。[対象ファイルとブランド素材の利用条件](public/licenses/BRAND.txt)をご確認ください。

「プ譜」は株式会社ゴトーラボの登録商標です。
