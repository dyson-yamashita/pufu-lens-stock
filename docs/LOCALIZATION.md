# 言語設定と翻訳

最初の対応言語は日本語（`ja`）と英語（`en`）です。画面をDOM走査で書き換えたり、保存済み文書を取得時に翻訳したりせず、アプリ所有の文言を辞書から表示します。

## 言語の優先順位

- 公開の言語付きURLはパスで言語を固定します。日本語は `/`・`/manual`・`/privacy`・`/terms`、英語は `/en`・`/en/manual`・`/en/privacy`・`/en/terms` です。これらの応答は `Accept-Language` で転送しません。
- 未ログインで言語URL以外の画面へ入る場合は、明示したブラウザー内設定、ブラウザーの主言語の順に選びます。日本語の地域変種は日本語、それ以外は英語へフォールバックします。
- 初回登録では選択した言語をアカウントへ保存します。登録済みのアプリ画面とMCPはアカウント設定を優先します。新規アカウントのDB既定値だけでは、登録前の選択を上書きしません。
- トップ・マニュアル・法務の本文はビルド時に言語別の静的HTMLとして出力し、JavaScriptなしでも読めます。Workerが既存の `secureHeaders()` 経由で配信します。これらの表示はアカウントの生成言語を変更しません。

## 主な編集先

| 対象                                                 | 編集先                                                                                                                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 言語コード・表示名・Intl書式・生成指示・Editor対応   | `shared/locale.ts`                                                                                                                                            |
| サーバーの生成テンプレートとMCP文言                  | `shared/locales/`                                                                                                                                             |
| アプリ専用のi18nextとブラウザー選択                  | `src/i18n/i18n.ts`                                                                                                                                            |
| 画面・既知エラーの翻訳                               | `src/i18n/locales/`                                                                                                                                           |
| マニュアルの構造・操作説明                           | `src/features/manual/UserManual.tsx` とその翻訳キー                                                                                                           |
| 法務・トップ・マニュアルの静的HTMLとhreflang/JSON-LD | `src/features/legal/LegalPage.tsx`、`src/features/auth/HomeShell.tsx`、`src/features/manual/UserManual.tsx`、`scripts/legal-pages-plugin.ts`、`shared/seo.ts` |
| 公開HTMLの配信とセキュリティヘッダー                 | `server/features/public-projects/public-pages.ts`、`server/features/public-projects/document-headers.ts`、`cloudflare.config.ts`                              |
| 画像ラベルと改行                                     | `shared/pufu-image-labels.ts`、`packages/pufu-image/src/svg.ts`                                                                                               |

アプリは独立したi18nextインスタンスを使います。Pufu Editorは独自のReact-i18nextインスタンスを使うため、アプリのインスタンスをグローバル登録したり、Editorをアプリの `I18nextProvider` で包んだりしません。Editorへは明示的な `lang` を渡します。

## 言語を追加する手順

1. `shared/locale.ts` のレジストリへBCP 47コードと設定を追加します。アカウント列はTEXTで、言語追加のたびのDB列追加やenum移行は不要です。
2. サーバー辞書、MCP記述ガイドライン、UI辞書とその言語マップを追加します。型付き `Record<Language, ...>` により登録漏れを確認します。文章中の変数は静的キーと補間値へ分け、ユーザーの文章を翻訳キーにしません。
3. マニュアル、法務本文、トップ、静的出力・言語別URLリンクを対応させます。静的HTMLはビルド成果物なので、SPAだけを変更しても配信済みHTMLには反映されません。
4. Editorとフォント・文字幅・改行・必要な文字方向を確認します。現在のPufu Editor 0.9.20は `ja` / `en` 対応です。第三言語を有効にする前にEditor側の対応も必要です。
5. catalog coverage、ブラウザー言語・保存設定・既存アカウントの優先順位、生成ジョブ、MCP、画像と実Editorを検証します。E2Eの `LANG-001` はdesktop/phoneを対象にします。

## 生成と保存データ

要求を受け付けた言語は `processing_jobs.language` に同一INSERT内で固定します。記事から後で作る問いとメモリにも親の言語を引き継ぎます。設定変更や読み取りだけではAIを起動しません。

既存の本文、メモ、問い、プ譜のUUID・コメント・並び順は維持します。言語変更後のメモリ更新では、以前の生成言語と異なる場合に全件から再構築し、異なる言語の生成文を差分マージしません。ローカルデモの本文抜粋は出典をそのまま表示するため、出典の言語が残ります。

MCPのツール名、JSONキー、画像リソースの識別名・URIは固定し、表示タイトル・説明・案内を翻訳します。画像リンクの1時間TTLと更新・削除による失効は変わりません。MCPクライアントがツール説明をキャッシュする場合は、言語変更後に接続情報の再読み込みが必要なことがあります。
