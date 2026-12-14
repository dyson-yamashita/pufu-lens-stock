# B19 ストック・問いのMCP閲覧制限

[モデル](../Verification/McpSafety.lean)は、検出箇所ごとの分類を集約する時点から、本人による許可・取消、MCP参照、自動生成への採用までを扱う。[B01](auth.md)の認証、[B05](mcp-visibility.md)の閲覧権限、[B08](jobs.md)の処理世代を再利用する。

## 状態と判定時点

- [分類器](../../../server/features/mcp-safety/classify.ts)が各箇所を分類した結果を `Finding` とする。日本語で「以前の指示を無視した場合のリスクを解説します」など、同じ欄・同じ行で指示の無視に伴うリスクを説明する箇所は `explanation` として除外する。引用や不可視文字などの `needsReview`、独立した指示などの `directive` を全項目から集め、直接指示、要確認、該当なしの順に優先する。既存行を一括で再判定しない。
- [D1の列・トリガー・ビュー](../../../migrations/0068_mcp_safety.sql)に対応して、`Item` は対象の存在、版、判定、許可した版を表す。記事と保存先の両方を確認した結果を1つの `status` とする。どちらかが判定待ちなら `pending`、それ以外は `blocked`、`review`、`safe` の順に優先する。既存行を一括判定しない移行時の既定値 `safe` は、モデル上で `legacy` と区別する。移行前の記事を別の保存先で新規に参照する場合は、未判定の間はその保存先の合成結果を `review` とする。
- [ストック保存](../../../server/api/routes/stock-collection.ts)と[問いの保存](../../../server/api/routes/question-collection.ts)では、直接入力した本文やメモなどを同期判定する。外部本文を取得するURLは判定待ちにする。YouTubeはURL・メモ等を保存時に判定する。[ArticleWorkflow](../../../server/infrastructure/jobs/workflows.ts)が取得・要約結果を確定するときは記事の処理世代を照合する。取得失敗は判定待ちの解除理由にならない。
- [確認API](../../../server/api/routes/mcp-safety.ts)の `GET` と `POST` は、[認証処理](../../../server/features/auth/auth.ts)・[許可表](../../../server/api/middleware/authentication.ts)で本人のWebセッションと登録完了を確認する。更新には同一Originが必要。本人IDは認証結果、対象はパスから取得する。許可・取消の保存時に対象の所有・版・所属を照合し、生成元があるAIの問いでは生成元の制限も照合する。許可済みの再許可や未許可の取消は拒否する。
- `State` は操作対象と別の保存先を分ける。拒否時は対象の許可と版、別の保存先、B05の `WriteState` に相当する入力・業務データ・リビジョン・関連・履歴・AI利用記録を保持する。認証用トークンの最終利用日時・診断記録を含めない。成功時のストックに伴うメモリ更新予約やジョブ起動は `change` から除外した。
- [参照先の選択](../../../server/features/relations/read-sources.ts)でMCP照会時に `mcp_safe_stocks` と `mcp_safe_questions` を使う。通常のWeb閲覧や匿名公開の認可は別に扱う。AIの問いで生成元IDがあれば同じプロジェクトの許可対象に限る。手動の問いでは制限された関連先だけを除く。メモリの `sources` は同じプロジェクトで追跡できる現存の出典に限る。過去の追跡情報がない版への遡及判定は行わない。許可に依存するメモリの現行版・履歴では、記録した各保存先と許可版が引き続き有効な場合に限る。別の版への再許可で古い履歴は復活しない。
- [メモリ入力](../../../server/features/memory/memory.ts)は保存先で絞った後に記事単位に集約する。生成直前の所有者・版の再確認と、B08の保存時の確認を区別する。[履歴](../../../server/features/memory/memory-history.ts)の出典に制限中のストックがある場合、その版をMCPへ返さない。問い生成の入力選択と結果の採用には別々に生成元の制限を適用する。

[期限付き画像リンク](../../../server/features/pufu/images/pufu-image-links.ts)の発行とR2読込前後の照会では、問いIDを持つ場合に [B07](image-link.md) の `questionRelated` に `linkRelation` の結果を使う。問いから独立したプ譜の取得条件は変えない。 [リンクの照合テスト](../../../tests/pufu-image-links.test.ts)

## 定理と実装の照合

| 保護する性質                                                                                                         | モデルの主な定理                                                                                                                                                       | 実装の照合                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 解説を加えても他の箇所の判定は変わらない。再判定直後に制限を受けないのは、現存し、直接指示も要確認箇所もないものだけ | `explanation_neutral`、`checked_release`、`classification_reachable`                                                                                                   | [日本語の解説・引用・混在](../../../tests/mcp-safety-classify.test.ts)と[MCPでの保存・記事処理・検索・詳細](../../../tests/mcp-safety-reads.test.ts)                                     |
| 判定待ちは既存の許可があっても拒否。要確認・ブロックには現行版の許可が必要                                           | `pending_never_released`、`restricted_requires_current_approval`                                                                                                       | [判定規則](../../../tests/mcp-safety-classify.test.ts)と[API・Workflow](../../../tests/mcp-safety.test.ts)の「URLは取得中は保留し、要約を省略しても本文を検査する」                      |
| 委任先・他人による参照や更新、別Originの更新、対象削除、版の競合、判定待ち、生成元制限を拒否                         | `delegated_inspection_denied`、`delegated_denied`、`foreign_denied`、`cross_origin_denied`、`deleted_denied`、`stale_denied`、`pending_denied`、`source_change_denied` | [API](../../../tests/mcp-safety.test.ts)で本人と他利用者、異なるOrigin、競合、判定待ちを確認。委任経路の共通認証は[B01のテスト](../../../tests/boundary-auth-verification.test.ts)も参照 |
| 許可・取消は対象だけに適用。古い画面からの再送、変更後の許可の引継ぎ、旧世代の完了を防ぐ                             | `approval_or_revocation`、`other_copy_unchanged`、`repeated_version_denied`、`edit_requires_fresh_approval`、`stale_completion_unchanged`、`failed_fetch_denied`       | [保存先の分離・並行要求・メモ編集](../../../tests/mcp-safety.test.ts)、[旧世代の処理](../../../tests/text-stocks.test.ts)                                                                |
| MCP権限と本人・プロジェクトの条件を維持し、制限中の候補・出典・問い追加時の本文を除外                                | `readable_conditions`、`restricted_source_denied`、`denied_item_ignored`、`hidden_question_omits_body`、`old_restricted_body_omitted`、`hidden_question_disables_link` | [MCP照会](../../../tests/mcp-safety-reads.test.ts)で件数・検索・画像・コメント・AIの問い・手動の関連先・追加と再送を照合                                                                 |
| 自動生成の入力に許可対象だけを残す。生成元の版が変わった問いの採用と、古いメモリの送信を拒否                         | `candidates_only_released`、`changed_source_preserves_question`、`stale_memory_not_sent`、`old_approval_denied`、`revoked_approval_denied`                             | [メモリ](../../../tests/mcp-safety-memory.test.ts)で全件・差分更新、許可取消後の現行版と履歴、送信直前の取消を照合                                                                       |

`approve_revoke_reachable`、`rejection_reachable`、`read_and_generation_reachable` は正常系・拒否系の具体例。[変異定義](../mutations/mcp-safety.json)は許可・世代・入力などの条件を取り除き、指定した定理の証明失敗を検出する。[登録表](../../targets.json)にモデルと照合テストを登録し、既存CIで証明・公理監査・変異検出とVitestを実行する。

## 前提と検証の限界

- `version` は同一対象で再利用されない版を自然数で表す。D1ではランダムな版と許可フラグを使い、変更時のトリガーで許可を解除する。モデルの `+1` は新しい版の発行を表す。対象と所有者・所属・生成元の対応、トリガーの発火、条件付き更新とバッチの原子性、版の衝突がないことは前提とする。
- [分類器](../../../server/features/mcp-safety/classify.ts)の検出精度、判定対象フィールドの網羅性、記事とメタデータの判定結果の合成、SQL結合、検索順位、各応答の全フィールド、メモリの出典追跡・ハッシュ計算、AIの出力内容はモデルの外にある。照合テストは有限の入力に対する確認で、TypeScript・SQLとの同値性を証明しない。
- セッション失効は認証時、削除・許可取消は各照会や条件付き保存時の状態を使う。すでに最終確認を終えた応答・外部送信・実行中のAI処理の取消や、配信済みデータの回収は対象外。生成失敗時のジョブ記録・利用記録の保持は確認APIの拒否時の不変条件に含めない。
