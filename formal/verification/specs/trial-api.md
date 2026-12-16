# B20 ログイン前の試用中のAPI通信

[HomeEntry](../../../src/features/auth/HomeEntry.tsx) は設定と本人照会を終えた後、未ログインで `trial=1` のときだけ [TrialProvider](../../../src/features/trial/TrialProvider.tsx) を開く。共通クライアントを遮断してから子を描画する。[api / send](../../../src/lib/api.ts) は以降、パスやメソッドを問わず、フィードバック開始と fetch の前にローカルで拒否する。サーバーに送らないので、この要求による業務データ・版・関連・履歴・利用枠の更新はない。

[モデル](../Verification/TrialApi.lean)の `enter` はページに既に遮断があるか、試用指定があるか、本人照会の結果が未ログインかを入力とする。`dispatch` は共通APIを1回呼んだ時の計測開始回数と送信回数を扱う。

- `trial_rejected` と `stays_locked` は試用開始とその後の再判定でいずれの回数も増えないことを示す。リセット、履歴移動、画面の破棄でも同一ページ内では解除しない。
- `signed_in` と `ordinary_page` は新しいページでログイン済みの場合と試用指定がない場合に通常のAPI経路を維持する。`reachable` は両経路の具体例を示す。[変異検査](../mutations/trial-api.json)は遮断、ページ内の維持、本人・試用指定の条件、拒否前の計測を検査する。

[Vitest](../../../tests/trial-api.test.ts) は分岐を忘れた子の初回処理、保存、削除、生成、共有、遅延した要求等を実クライアントから送信直前まで照合する。[TRIAL-001〜003](../../../packages/e2e/tests/trial.e2e.ts) と [QUESTION-001](../../../packages/e2e/tests/question-settings.e2e.ts) はローカルのブラウザーで試用操作、別タブ・履歴、ログイン前後の分離、通常の保存を確認する。

新しい文書は独立したJavaScript実行環境で起動する前提。設定・本人照会の正しさ、開始済みの通信の取消し、共通APIを経由しない静的資産取得・ブラウザー機能・第三者スクリプト、実際のGoogle認証やサーバーの認可はこのモデルの証明範囲外。
