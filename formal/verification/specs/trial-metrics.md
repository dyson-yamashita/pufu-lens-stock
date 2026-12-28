# B22 匿名試用の集計

[モデル](../Verification/TrialMetrics.lean)は、[B20](trial-api.md) の共通APIとは別の[計測送信](../../../src/features/trial/metrics.ts)と[専用Worker](../../../server/trial-metrics.ts)を扱う。

- send は有効な未ログイン画面の初回操作だけを固定6値のいずれかにする。signed_in と repeated は送信抑止、reachable は送信、受理、Cookie付き拒否の具体例。未ログインの判定は画面側で完了する。Workerはアカウント照会を行わない。
- receive の rejected は停止、POST以外、URL不一致、Fetch Metadata不一致、Origin不適合、Cookie・認証・参照元あり、媒体型不一致、符号化、48バイト超、列挙外、制限超過のいずれでも全カウンターと業務状態が不変であることを示す。counted は正常例の指定日・区分だけの加算、business_preserved は全要求でユーザー・公開データ、版・履歴・関連・AI利用記録を表す抽象値の不変を示す。制限器内部の消費は対象外。
- cleanup の expired と retained は直近90日を境にした削除と保持を示す。日付はJSTの通算日、削除基準はCron予定日。受信したWorker版の設定で判定し、停止前に受理した要求の中断は保証しない。

[変異検査](../mutations/trial-metrics.json)は本人判定・同一オリジン条件の欠落、加算の上書き、期限ずれを検出する。`python3 formal/verify.py` で実行する。本人照会、ヘッダー判定、デコード、日付変換、制限器判定、D1の原子性は抽象化している。[送信](../../../tests/trial-metrics.test.ts)、[StrictModeとAPI遮断](../../../tests/trial-api.test.ts)、[MiniflareのHTTPとD1・集計SQL](../../../tests/trial-worker.test.ts)、[ブラウザー操作](../../../packages/e2e/tests/trial.e2e.ts)で照合する。[Quint](../../../docs/QUINT.md#匿名試用の初回判定) が初回判定の順序を扱う。本番Route、外部のログ設定、Cronの実行、通信到達性は保証しない。
