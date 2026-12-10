# Pufu Lens

記事やメモをプロジェクトごとに集め、AIの要約と問いで考えを深めるアプリです。関心や知識を「メモリ」に整理し、行動計画となる「プ譜（プロジェクト譜）」を作成・編集できます。

[Pufu Lens 公式サイト（pufu-lens.dev）](https://pufu-lens.dev/)

## 画面イメージ

パン店向けの取り置き予約サービスを題材にした、架空の新規事業開発の例です。ローカルデモで撮影しました。

### ストックの詳細

![保存した文章の概要と要点を表示したストックの詳細画面](docs/screenshots/readme-stock-detail.png)

### プ譜（プロジェクト譜）

![獲得目標、勝利条件、施策を図で確認できるプ譜の拡大画面](docs/screenshots/readme-pufu.png)

## ローカルで試す

[package.json](package.json) の `engines` と `packageManager` にあるNode.jsとpnpmを使います。Corepackを使う場合は、初回に `corepack enable` を実行します。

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

共有するときは [ユーザーマニュアル](https://pufu-lens.dev/manual) の公開設定を確認してください。

## 詳細ドキュメント

- [外部連携と本番運用](docs/SPEC.md)
- [配布スキル](skills/README.md)
- [ブラウザーE2E](packages/e2e/README.md)
- [境界処理の形式検証](docs/FORMAL_VERIFICATION.md)
- [お知らせの運用](docs/ANNOUNCEMENTS.md)
- [フィードバック保守](docs/FEEDBACK.md)
- [接続切断の切り分け](docs/diagnostic-logging.md)

## ライセンス・商標

独自ソースコードのライセンスは [BSD-3-Clause](LICENSE) です。第三者コードは各提供元のライセンスに従います：[Pufu editor（BSD-3-Clause）](public/licenses/pufu-editor.txt)、[Miniflareパッチ（MIT）](patches/LICENSE-MIT)、[MCP Apps SDK](public/licenses/mcp-apps.txt)。

「プ譜」は株式会社ゴトーラボの登録商標です。
