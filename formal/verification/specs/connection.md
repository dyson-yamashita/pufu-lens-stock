# B03 MCP接続設定・失効・refresh

対象モデルは [Connection.lean](../Verification/Connection.lean)。

## 実装から確認した境界

- [oauth.ts](../../../server/mcp/oauth.ts)の接続管理入口は本人セッション・onboarding・変更時のOrigin確認を要求し、本人のgrant一覧から対象を解決する。PATCHはscopeを元grantの部分集合に制限する。projectは本人所有の未アーカイブのものを選び直せる。初回認可projectからの拡張禁止という制約はない。`null`は今後作成するものも含む全件、空配列の登録は400。
- [handleMcp](../../../server/mcp/server.ts)はprops形式、OAuth認証、現在のユーザー存在/onboarding、unwrapToken結果とユーザー一致を確認する。[getMcpConnectionSettings](../../../server/mcp/connection-settings.ts)はuser/grant双方をキーに照会する。失効tombstoneなら401。scopeは認証scopeと最新設定の積集合。projectは最新設定を優先し、現在本人が所有する未アーカイブのprojectだけに絞る。制限付き集合が空なら403とし、全件へ戻さない。
- [tool-context.run](../../../server/mcp/tool-context.ts)がツール別scopeを確認し、不足時は実API処理を呼ばず403を返す。API許可表や各所有者検査も別途適用される。
- DELETEはDBにrevokedのtombstoneと空scopeを書いてからproviderのgrantを失効する。PATCHのUPSERTは既存tombstoneを復活させない。OAuthの`tokenExchangeCallback`も最新設定のrevokedを読み、元scope・最新設定（未保存なら元scope）の両方にoffline_accessがある場合だけproviderの期限設定を使う。なければ初回は`refreshTokenTTL: 0`で発行を止め、更新時は`invalid_scope`で拒否する。
- `@cloudflare/workers-oauth-provider`の`handleAuthorizationCodeGrant`はcallbackに保存済みの`grantData.scope`を渡し、TTL=0ならrefresh tokenと`refreshTokenId`を発行・保存しない。`handleRefreshTokenGrant`は保存済みcurrent/previous tokenとの照合、client、期限、unwrapをcallbackより前に検証し、callbackの`scope`には保存grantのscopeを渡す。要求の`scope`から作る`requestedScope`は別引数であり、元grantを書き換えない。1.4.0では`refreshTokenTTL`は初回交換にだけ、`refreshTokenIdleTTL`は更新時にだけ適用される。

## 連携メモ

- [メモの保存](../../../server/mcp/connection-notes.ts) は所有者と接続ごとのキーを使う。認可時はサーバーが生成した参照ID、それ以外は専用の接頭辞を付けたgrant IDを使い、ユーザー内で一意と仮定する。空欄は `none`、本文は自然数で表す。接続の解除時にD1の失効記録とメモ削除を同じバッチで確定し、保存時のSQLで失効を確認する。解除前に取得した一覧応答や表示済みの内容の取り消しは保証しない。
- `editNote` は管理者判定と失効確認を通った場合だけ変更する。権限・プロジェクトを含む `State` とメモを分け、メモ単独の書き込み対象は `Notes` に限る。`note_saved`、`note_isolated`、`note_denied`、`note_blocked_after_revoke` で正常更新・別の利用者と接続の保持・拒否・解除後の再保存拒否を確認する。
- [認可テスト](../../../tests/mcp-oauth.test.ts) と[設定テスト](../../../tests/mcp-connection-settings.test.ts) で、本文の非送信、認可失敗時の後始末、別の接続・権限の保持、解除を照合する。認可プロバイダーとD1をまたぐ障害、ID生成、入力の長さ、DOMとHTTP応答は証明対象外。

## 認可期限

- 初回コード交換時と更新時にそれぞれ30日（2,592,000秒）を設定する。既存grantの保存形式を維持し、現在の期限内に更新できたものから移行する。MCP呼出しだけでは延長しない。
- `timedRefresh`は保存済み期限とcallback前後の判定時刻を秒単位で受け取る。どちらかで残り60秒未満なら拒否（`too_late_preserves_grant`）。発行・検証・権限で拒否された場合も延長しない（`denied_preserves_grant`）。成功時は後の判定時刻から30日（`refresh_slides`）。初回期限を超える更新と処理中の失効を具体例とし、固定期限への置換・期限再検査の削除・拒否時の延長を変異で検出する。
- [OAuth照合テスト](../../../tests/mcp-oauth.test.ts)は残り60秒で2回更新し、1時間のaccess、scope、対象、保存期限と残り59秒・期限到達時の拒否を確認する。設定照会中の失効、並行更新の保存順、直前世代による応答紛失時の再送と世代交代後の拒否も確認する。[Quint](../../../docs/QUINT.md#mcp認可の更新と連携メモ)は直列の操作列を検査する。
- 成功はgrantのローテーションと期限のKV保存を指す。後続のaccess保存や通信に失敗しても巻き戻らない。拒否で業務データ・版・関連・履歴・設定・受付数を変更しない。OAuthの利用記録や失効済みgrantの削除は保護対象外。実KVでの拠点間伝播や同時書込の一意性は保証しない。

## アーカイブと復元

- [アーカイブAPI](../../../server/api/routes/projects.ts)の `setArchive` はWebセッション・認証・Origin・登録完了とUPDATE時の所有者一致を条件に、指定の状態だけを保存する。`archive_denied` と `archive_restore` は拒否時の不変性、成功時の除外と復元を扱う。モデルではIDが一意な既存行と有効な真偽値を前提とする。
- [activeMcpProjects・selectMcpProjects](../../../server/mcp/connection-settings.ts) に対応する `available_only_active_owned` は、全件・選択の両方で、解決したIDに所有者・未アーカイブ・選択範囲を満たす行があることを示す。許可の保存値と各要求の実効IDを分ける。全件許可で実効IDが0件なら空の一覧、個別許可で0件なら403。`archived_rejected_example` と `restored_example` で拒否と復元の到達性を示す。
- アーカイブ操作は接続設定を変更しない。`edit_preserves_selection` は名前・scopeだけの保存（`keep_projects`）で初回認可または直近設定の対象を維持することを示す。対象を明示的に選び直した場合はその設定に従う。`getMcpConnectionSettings` はD1の同一トランザクションで接続設定と未アーカイブの所有プロジェクトを読む。Leanの `resolve` はこの単一の状態を入力に取る。D1のバッチが異なる時点の値を混ぜないことは実行環境の前提。MCPは各要求の許可先照会時に判定し、照会後の書込確定・応答までに状態が変わっても実行中要求の取消しは保証しない。画像リンクの再照会は[B07](image-link.md)を参照。
- [実APIテスト](../../../tests/project-archive.test.ts)で本人の変更・再送、他人とトークンの拒否、全件と個別の検索・詳細・書き込みと復元を確認する。拒否でプロジェクトやストック、版・関連・履歴・接続設定を変更しない。認証利用記録と診断ログは保護対象外。個々の副作用すべての同値性は証明しない。[OAuth](../../../tests/mcp-oauth.test.ts)と[接続設定](../../../tests/mcp-connection-settings.test.ts)で候補表示・直接指定の拒否・空集合と設定保持を照合する。設定照会直後に別プロジェクトへの変更と旧対象の復元を挟んでも、旧許可を復活させないことを実要求で確認する。

## モデルと状態遷移

`Grant`はownerと各入口へ渡るscope/project上限を表す。アクセス解決ではprovider検証済みの`ctx.auth.scope`、管理では元`grant.scope`を同じ型でパラメータ化する。元grantからaccess tokenのscopeを導くOAuth内部の処理は証明対象にせず、access tokenのscopeが元認可以下であることはprovider検証の前提。refreshの発行・入口では`Grant`を保存済みの元grantとし、そのscopeの受け渡しを明示的にモデル化する。`lookup`はowner/grantの二重キー。`Request`のprovider検証・ユーザー存在・同意・propsOwner一致を別のguardにする。`resolve`は現在のSettingsからAccessを構築し、最新scopeとの積集合と現在のproject所有者を適用する。`none`の全件と`some []`の空集合を区別する。Scopeの各constructorはshared/mcp.tsの8権限に対応する（`memoryRead`は`memories:read`、`offline`は`offline_access`）。

`State`は設定行、refresh受付数、抽象業務版。`edit`はセッション/認証/Origin/同意/owner、tombstone、元scope部分集合、本人project集合を確認して設定を書き換える。`revoke`はtombstoneを残す。`tool`は必要scopeがある場合だけ抽象業務版を更新する。

refreshは発行→provider検証→callbackの小さい合成モデルに分ける。`refreshAllowed`と`refreshCallback`はcallback単体の低水準関数で、現在の失効、元scopeと最新設定のoffline_accessを検査する。`refreshTTL`は元scopeと発行時設定のoffline_accessを両方要求する。`mintRefresh`は失効しておらずTTL>0の場合だけ、元`Grant`を保持する`RefreshCredential`を発行する。`validateRefresh`は存在するcredentialの元grantをそのまま返し、`true`を渡しても欠けているcredentialを作らない。

公開遷移`refresh providerValid g issuanceRows s`は、認可コード交換時の`issuanceRows`から`mintRefresh`したcredentialだけを検証し、その保存grantを`refreshCallback`へ渡す。`issuanceRows`とcallback時の`s.settings`は任意に異なってよい。したがって元offlineなし→TTL=0→credentialなし→refresh入口拒否を、providerValidに元offlineありという仮定を加えずに証明する。発行後の設定変更も扱うが、任意に偽造したcredentialを低水準関数へ渡した場合の安全性は主張しない。成功時もrefreshは設定と業務版を変えず、拒否時は受付数も含む全状態を維持する。

## 定理と照合

| 性質・具体定理                                                                                                                                                                                                                                           | 実装・照合テスト                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 元scopeと最新scopeの積集合: `scopes_never_exceed_original`, `latest_scope_required`, `ungranted_scope_removed_example`                                                                                                                                   | handleMcpのscope.filter。追加[boundary-auth-verification.test.ts](../../../tests/boundary-auth-verification.test.ts)「B03 初回単一projectから本人の別projectと全projectへ既存トークンの設定を変更できる」はDBに元scope外のstocks:writeを混ぜても実OAuth→add_stockが403で業務DBを維持することを確認                                                      |
| owner一致と二重キー: `wrong_owner_rejected`, `foreign_settings_ignored_example`, `foreign_project_rejected_example`                                                                                                                                      | user_id/grant_id照会と本人project SQL。既存[mcp-connection-settings.test.ts](../../../tests/mcp-connection-settings.test.ts)「他人・CSRF・不正な入力・未認可の権限追加を拒否し設定を維持する」                                                                                                                                                          |
| 最新project、初回範囲から拡張可能: `initial_success_example`, `project_change_beyond_initial_grant_example`, `all_projects_setting_example`                                                                                                              | 上記追加B03テストは初回alice-project→alice-second→nullへ変更し、同じ発行済みaccess tokenが現在の本人2件だけを返す                                                                                                                                                                                                                                       |
| 空集合は全件ではない: `empty_is_not_all_example`                                                                                                                                                                                                         | 上記追加B03テストはDBに空集合を直接置き、実MCP入口の403を確認。登録自体の400と削除後projectの403は既存connection-settingsテスト                                                                                                                                                                                                                         |
| 失効でaccess/refresh拒否: `revoked_access_rejected`, `revoked_refresh_rejected`, `revoked_denial_example`                                                                                                                                                | 追加「B03 tombstoneは発行済みaccess・refreshと設定の復活を拒否する」。OAuth側grantを残してDBのtombstoneだけを置き、旧access 401・refresh invalid_grantを実入口で確認                                                                                                                                                                                    |
| 復活禁止・管理拒否: `revoked_settings_cannot_revive`, `management_denial_preserves_all`                                                                                                                                                                  | 上記追加テストはtombstone後PATCH 404とrevoked/scopes維持を確認。DELETE実経路・他人・CSRFは既存connection-settingsテスト                                                                                                                                                                                                                                 |
| refresh正常とoffline取消: `refresh_success_example`, `offline_removal_blocks_refresh_example`, `offline_removal_zero_ttl_example`, `refresh_preserves_business`                                                                                          | 既存connection-settings「保存した名前・対象・権限を一覧と既存/更新トークンに適用する」は正常refresh→現在設定反映→offline取消後invalid_scopeを確認                                                                                                                                                                                                       |
| 元offlineなしの発行・入口拒否: `original_offline_missing_zero_ttl`, `original_offline_missing_no_credential`, `original_offline_missing_refresh_rejected`, `added_offline_cannot_refresh_example`, `added_offline_after_issuance_cannot_refresh_example` | 追加B03「元認可にofflineがなければ後付け設定でもrefreshを発行せず不正な更新を拒否する」は実PKCE認可後・コード交換前の同grantのD1設定へoffline_access/stocks:writeを直接混入。交換成功でもrefresh_tokenなし、KVの元scope維持・refreshTokenId/previousRefreshTokenIdなし、不正refresh要求invalid_grantとKV不変、既存accessの権限不足403・業務DB不変を確認 |
| callbackと入口の区別・保存grantの受渡し: `callback_rejects_added_offline_example`, `minted_credential_preserves_original`, `latest_offline_missing_refresh_rejected`, `provider_denial_preserves_all`, `refresh_preserves_settings`                      | [OAuth照合テスト](../../../tests/mcp-oauth.test.ts)はローカルKVに更新資格を残して元scopeだけからofflineを外し、設定にofflineがあっても拒否することを確認。実入口のcredential発行禁止は上記PKCE/KV照合、通常refresh成功と最新offline取消拒否は既存connection-settingsテストで確認                                                                        |
| 必要scope不足は業務不変: `missing_scope_preserves_business`                                                                                                                                                                                              | 上記追加B03テストのadd_stock拒否とarticles/stocks/projects/jobs/キー/users.memory_revision比較、既存[mcp.test.ts](../../../tests/mcp.test.ts)のscope拒否                                                                                                                                                                                                |

接続設定に関する変異は最新scopeの積集合・失効access・project所有者・offline refresh・tombstone更新防止・発行TTLの元offline条件を個別に外す。発行と更新の元scope検査は別々に外し、`added_offline_cannot_mint_example`と`callback_rejects_added_offline_example`の失敗を確認する。[connection.json](../mutations/connection.json)の対応定理で証明失敗を確認する。

## 判定時点・未検証の前提

設定はhandleMcpのunwrapToken後のDB照会時、refreshはtokenExchangeCallbackの照会時に判定する。既存の「認証済みリクエストと解除が競合しても元の権限に戻さない」テストはunwrapTokenと設定読込の間の競合を確認する。設定読込後に始まった失効/変更による実行中ツール取消し、最後の所有者照会と保存の競合はモデル・追加テストの対象外。

providerVerified/providerValidはOAuthライブラリによる署名・暗号・grant/client/resource・access token期限・current/previous refresh token照合・unwrap検証を抽象化した前提。providerValidは元scopeのoffline条件を仮定しない。credentialの発行有無と保存grantの受渡しはモデルに含めるが、暗号的な偽造不可能性、KV記録の完全性、rotationの内部手順、ライブラリ全体、KV/D1間の原子性、ネットワーク、props/JSONのパーサー、SQLとの同値性は証明しない。公開refreshは同じ元grantの発行履歴を圧縮した経路であり、任意のcredential/別scopeのgrantを外部入力する経路ではない。期限の遷移に加え、証明するのは元offlineなしの新規credential発行禁止、そこからのrefresh入口拒否、失効/最新offline取消後のrefresh拒否、および元offline不足/最新offline取消時の発行TTL=0であり、認可済み実行中要求の取消しや発行済みtokenの回収ではない。管理APIの入力長/重複除去、旧project_id列からの互換解決・移行は既存テストへ委ねる。全件AccessはownerのSQL絞り込みを利用する前提で、全データの読み取り非漏洩はB05で扱う。

## 同じ利用者による複数の認可

`authorize` は新しい固有のgrant IDが発行され、providerが対象とする既存認可のKV削除がすべて成功した状態を表す。対象は同一ユーザーの認可。CIMDでは新しい認可の追加後も既存の各grantとそのscope・projectがそのまま残る（`cimd_preserves_prior_grants`）。登録済みクライアントではclient IDとresourceが両方一致する旧grantを置換する（`registered_replaces_matching_grants`）。resourceはこのアプリの単一MCPリソースを前提に、正規化と旧grantのresource補完を終えた識別子で表す。複数audience配列の照合は対象外。明示的な解除後に残るのは、元から存在し解除IDと異なるgrantだけ（`individual_revocation`）。この3条件にはそれぞれ変異を登録した。

[OAuthの照合テスト](../../../tests/mcp-oauth.test.ts)で同一ユーザーの認可を扱う。現在設定とのscope積集合、refresh時の設定不変、解除後の拒否には上記の既存定理を使う。分類に使うURLの構文、個々のトークンの暗号処理、KV削除の個別失敗、並行処理とKVの伝播時間、ChatGPTが実際に選んだクライアントIDはモデルの対象外。
