# お知らせ・Push通知の運用

障害、利用上の重要な変更、大きな新機能に通知を絞ります。通常の配信時間は日本時間9〜20時です。公開先、日時とタイムゾーン、通知の要否を決め、日英の本文を確認します。

## 初回設定

[鍵生成コマンド](../scripts/generate-vapid.mjs) を管理者の端末で実行し、開発と本番の鍵を分けて保管します。対象アカウントを確認し、`wrangler versions secret put <変数名> --config dist/pufu_lens_stock/wrangler.json` へ保護したファイルを標準入力で渡します。`VAPID_SUBJECT` には受信可能な `mailto:` またはHTTPSの連絡先を指定し、`PUSH_ENABLED=true` と鍵を登録したバージョンを通常の手順で配備します。[変数の一覧](../.dev.vars.example)

実機で購読から通知本文への遷移と購読解除を確認します。iOS/iPadOS 16.4以降では、Safariからホーム画面へ追加したアプリで確認します。

## 登録・訂正

`pnpm announcements:register --example` で下書きの入力例、`--help` で操作を確認できます。公開と通知の意思が確認できたら、対象DBを選んで `--dry-run` の出力を照合し、同じ入力で登録します。将来の通知を登録すると指定日時以降に配信が始まります。訂正では元のIDと通知設定を引き継ぎ、追加通知を決めた場合は新しいIDを使います。

## 配信の確認と停止

台帳の `sent` はPushサービスが受理したことを示します。受信や開封は端末で確認します。外部受理とDB確定の間の障害では再送される場合があります。

緊急時は `PUSH_ENABLED=false` を設定して配備します。再開前に、配信を取りやめたお知らせを `notify:false, notifyAt:null` に更新します。受理済みの通知の回収はできません。鍵の漏洩時は停止して鍵を更新し、利用者に再購読を案内します。

Workers Observabilityの `announcement_push_delivery` またはD1の `push_deliveries` を記事IDと状態で集計します。購読URL、鍵、個別の購読レコードは共有しません。
