# Quintで反例を探してVitestで再生する

[テキスト保存の仕様](SPEC.md#api)に沿って、同じ内容のテキストを同じプロジェクトへ二重保存しないことを[移動モデル](../tests/models/StockMove.qnt)で検査する。[回帰テスト](../tests/quint-stock-move.test.ts)では反例の操作順と具体値を固定し、実際のAPIとローカルD1で照合する。

## 通常の検査

リポジトリのルートで `pnpm install --frozen-lockfile` を実行する。Quintは開発依存に固定している。

- `pnpm run quint:check` で6モデルの型と計21個の具体例を検査する。通常の `pnpm run typecheck` とCIにも含まれる。
- `pnpm run test tests/quint-stock-move.test.ts` で下記の反例と対照例を再生する。通常のCIでも実行し、Javaや反例ファイルは不要。
- `pnpm run quint:verify` で現行の移動判定を最大4操作までモデル検査する。`pnpm run quint:compare` は本文を直接比較する場合を同じ条件で検査する。どちらもこの範囲で `noDuplicate` の違反なし。モデル検査にはJava 21を用意する。Quint 0.35.0とApalache 0.62.4で確認した。初回はQuintがGitHubから検査ツールをダウンロードする。

## 問いの本文編集

[問いの編集モデル](../tests/models/QuestionEdit.qnt)は、通常の問いと振り返りで、編集開始・保存・別画面での編集・MCP許可の切替・再生成の開始と完了を組み合わせる。本文は3種類で、版の衝突はないと仮定する。本人の操作に限定し、同じ本文の再送は省く。

`pnpm exec quint verify tests/models/QuestionEdit.qnt --backend=apalache --invariant=safeEdit --max-steps=5` で、保存できるのは表示時の版または世代と本文が一致し、生成待ちでない場合に限ること、変更後に許可を引き継がないこと、手で編集した通常の問いを再生成しないことを検査する。実装では[版の照合](../tests/question-notes.test.ts)、[振り返りの世代と本文](../tests/reflections.test.ts)、[旧AIの問いの保持](../tests/short-stocks.test.ts)を確認する。

## プロジェクトのアーカイブ

[ProjectArchive.qnt](../tests/models/ProjectArchive.qnt) は本人の2件、他人の1件について、アーカイブ・復元（同じ操作の再送を含む）と全件許可・1件の個別許可への変更を組み合わせる。保存された許可から都度計算した対象が、操作ごとに除外・復帰させた期待集合と一致し、アーカイブ中や許可外のIDが混ざらないことを検査する。

確認ダイアログを開いてキャンセルした場合は対象が変わらず、確定すると選んだプロジェクトだけが除外される例も検査する。実画面のキャンセル・Esc・確定時のリクエスト数は [ARCHIVE-001](../packages/e2e/tests/project-archive.e2e.ts) で確認する。

`pnpm exec quint verify tests/models/ProjectArchive.qnt --backend=apalache --invariant=safeArchive --max-steps=6` で6操作まで検査する。各操作を直列に扱い、[WebとMCPの実経路](../tests/project-archive.test.ts)と[設定保存](../tests/mcp-connection-settings.test.ts)はVitestで照合する。

## MCP認可の更新と連携メモ

[認可期限モデル](../tests/models/McpRefresh.qnt)は更新可能な1件を対象に、1分・30日マイナス1分・30日の経過、更新許可の切替、解除、現・直前・初回トークンによる更新を組み合わせる。連携メモは空欄または記入済みで開始し、本人による2種類の本文への変更・消去と他人による変更を試す。解除後はメモが空で、それ以外では本人の最後の指定を保持すること、メモの変更が更新許可に影響しないこと、期限が最終許可時刻から30日後のままであること、直前世代が現世代より古いことを `pnpm exec quint verify tests/models/McpRefresh.qnt --backend=apalache --invariant=safeRefresh --max-steps=6` で6操作まで検査する。各更新は直列に扱い、秒単位の境界と並行処理の順序は[OAuthの実経路](../tests/mcp-oauth.test.ts)で照合する。

## 修正前の反例を再生成する

1. 以前の `stock-move.itf.json` があれば別名で保管する。
2. `pnpm run quint:verify --step=stepByArticleId` で記事IDだけを比較する旧判定を検査する。`noDuplicate` 違反で終了コード1になり、反例が `stock-move.itf.json` に出力される。ツールの起動失敗でも非ゼロ終了になるため、違反の表示とファイルの生成を確認する。
3. 別のコマンドとして `pnpm run quint:replay` を実行する。通常のテストに加え、生成した反例の入力値と操作順を修正後のAPIで再生する。重複する移動が409で拒否され、両方の所属が維持されれば成功。

タイトルを「検証メモ」に固定した例。検査器により本文や保存順が変わる場合がある。

| 操作                        | プロジェクトA | プロジェクトB |
| --------------------------- | ------------- | ------------- |
| Aに保存                     | 改訂稿        | 空            |
| Aの本文を編集               | 初稿          | 空            |
| Bに保存                     | 初稿          | 初稿          |
| AからBへ移動（修正前、200） | 空            | 初稿、初稿    |
| AからBへ移動（修正後、409） | 初稿          | 初稿          |

[本文編集](../server/features/stocks/text-stock-content.ts)は他の保存先への編集の波及を防ぐため、記事の識別子に `:edited:` と固有値を付ける。修正前は記事IDが異なると移動できた。[移動処理](../server/api/routes/stock-details.ts)は更新の確定時にこの接尾辞を除き、[新規保存](../server/api/routes/stock-collection.ts)と同じタイトル・本文・要約設定の組み合わせを照合する。

## 検査の範囲

Quintでは本人の2プロジェクト、各1件のテキスト、同じ明示タイトル、要約あり、本文2種類、移動元だけの編集と1回の移動を扱う。保存キーの衝突がないと仮定する。ITFの再生は保存2回・移動元の編集1回・移動1回の反例に対応する。別タイトル、要約設定の違い、移動先の同時編集や拒否時の副作用は[実装テスト](../tests/text-stocks.test.ts)で、移動の許可・拒否条件は[LeanのB15](../formal/verification/specs/text-stock.md)でも検証する。

## アカウント切り替え

[Accounts.qnt](../tests/models/Accounts.qnt) は主・追加の2人、未指定、許可外の計4種類の指定、2会話を扱う。Web の使用中または2件からの選択待ちを初期状態とし、切り替え・古い選択画面からの再送・現在のアカウントまたは全件のログアウト・許可画面の表示と承認・既存連携の追加先の解除・接続解除・会話内の選択・保存を直列に組み合わせる。切り替えでログイン件数が変わらず、個別ログアウト後は残りを選び直すまで未選択で、同じ選択画面からの再送は先に有効化したアカウントを上書きせず、全件ログアウト後は Web で再選択できず、保存先の列が古いタブや他の会話に左右されず、明示した許可先と一致することを `pnpm exec quint verify tests/models/Accounts.qnt --backend=apalache --invariant=safeAccounts --max-steps=6` で検査する。新規連携は全件または1件の所有者指定と、旧画面の追加指定の有無を扱う。切り替え後に本人が不一致の画面、別所有者のプロジェクト、追加指定による承認では許可を変えず、成功時に画面の本人だけを許可する。並行通信や OAuth 自体はモデル化しない。

## 匿名試用の初回判定

[TrialMetrics.qnt](../tests/models/TrialMetrics.qnt) は試用画面を表示した直後から、再描画、リセット、編集開始、キャンセル、未変更での確定、変更反映、ログインの7操作を組み合わせる。単一ページ内で表示・開始・反映・ログインの送信試行が各1回以下で、反映は編集開始を伴い、初回ログイン時点の反映有無が維持されることを検査する。

`pnpm exec quint verify tests/models/TrialMetrics.qnt --backend=apalache --invariant=safeTrial --max-steps=7` で最大7操作を検査する。通信の成否は送信済みフラグを戻さない前提。新規タブ・再読み込みは別実行で、配信保証やサーバーへの再送は対象外。[送信テスト](../tests/trial-metrics.test.ts)と[StrictModeの照合](../tests/trial-api.test.ts)を参照。
