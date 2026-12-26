# B21 複数ログインと操作対象

[モデル](../Verification/Accounts.lean) と [変異](../mutations/accounts.json) 。既存の B01・B03・B05 の検査に加え、次の判断を対象とする。

- web_switch、web_rejected、missing_session は [activate](../../../server/features/auth/browser-accounts.ts) での対象選択を表す。同じブラウザーが提示した Cookie のハッシュで検索したセッションを候補とし、同一 Origin・Bearer なし・画面の本人指定と現在の一致（指定があるとき）・所有者一致・有効期限内を要求する。拒否は現在の選択を変えない。通常の Google ログインは従来の OIDC を前提にする。
- picker_guard、picker_examples は、使用中のセッションがない選択画面での更新条件を表す。リクエストで提示した待機用 Cookie 内の全トークンと、D1 の更新時点で有効な使用中キーに対応するトークンの共通部分が空である場合だけ許可する。別タブで使用中に移ったキーは待機一覧の取得結果から消えるため、取得結果だけには依存しない。2件を残した選択画面と同一 Cookie の再送を [Web テスト](../../../tests/accounts.test.ts)で照合する。
- sign_out_both は全件ログアウト時にこのブラウザーの提示した各トークンの使用中・待機中の両方のキーを取り除き、他端末のキーを残すことを表す。入れ替えは同じトークンの状態だけを変更する。別タブで切り替えを挟んだ全件終了を HTTP と D1 で照合する。
- current_only、current_stale、current_examples は [logout](../../../server/features/auth/auth.ts) の個別ログアウトを表す。B01 の本人・同一 Origin 照合を前提に、有効なセッションのうち認証した使用中のキーのみを DELETE 時点で削除し、待機キーをそのまま残す。対象が待機に移った場合や期限切れは 409 で Cookie を消さない。成功時は使用中 Cookie を消す。次の選択まで Web の利用者が未確定であること、全件指定との区別、確定済みの MCP 許可の維持を HTTP と D1 で照合する。DB と Cookie の同時更新や画面描画は Lean の対象外。
- consent_iff は [selectedAccounts](../../../server/mcp/accounts.ts) で表示済み、選択済み、有効な追加セッション、登録完了、所有一致、未アーカイブの全条件を要求する。主アカウントのセッション、ハンドル、認可要求の検証を前提にする。
- no_fallback は [handleMcp](../../../server/mcp/server.ts) と [register](../../../server/mcp/tool-context.ts) の対象解決を表す。有効な OAuth 主体と接続単位の識別子で求めた対応表を入力とする。複数許可した場合の指定省略、対応表にない識別子、単独接続での別アカウント指定を拒否する。
- write_exactly と unavailable は、許可済み対象と保存先所有者・許可先・操作権限・失効状態による保存の可否を証明する。変更の列は業務データ、関連、履歴、版、利用記録への作用をまとめた抽象で、個々の SQL は証明しない。reachable は成功例と拒否例を含む。

[Web](../../../tests/accounts.test.ts)、[模擬Google](../../../tests/oauth.test.ts)、[MCP](../../../tests/mcp-accounts.test.ts) で HTTP、D1、ローカル OAuth 発行・更新・保存失敗、切り替え後の保存先、アーカイブ、権限変更と解除を照合する。Web はセッション検索時と切り替え時の D1 バッチ、追加の同意は確認画面と承認時、MCP は設定と対象の照会時に判定する。読込後の失効や削除と競合する実行中要求の中断、同時 Cookie 応答の順序全般、外部サービス、発行済みリンクの回収は対象外。
