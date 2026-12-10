# 接続切断の切り分け

Workers Observabilityで `request_id` を手掛かりに `http_response_ready` と `operation_failed` を照合します。呼び出し・Rayの情報はCloudflare側で確認します。HTTP応答の生成やジョブのdispatch完了と、クライアントへの到達やWorkflowの完了は別の観測です。D1メタデータの空配列から再試行の有無は判断できません。

記事取得の失敗は `article_fetch_failed` の段階・理由・HTTPステータスを見ます。リダイレクト後に失敗した場合は最後に確認した3xxが残る場合があります。[ログのフィールドと秘匿処理](../server/infrastructure/diagnostics.ts)

Worker起動前の拒否、本文ストリームの障害や強制終了はアプリのログだけでは切り分けられません。運用画面と実際のクライアントの観測を突き合わせます。
