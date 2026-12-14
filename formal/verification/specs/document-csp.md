# B18 公開HTMLのスクリプト配信元

[Worker](../../../server/index.ts) から [公開ページ](../../../server/features/public-projects/public-pages.ts) を通り、[documentSecureHeaders](../../../server/features/public-projects/document-headers.ts) がビルド済みHTMLの応答にCSPを設定する。ログイン状態にかかわらず、ブラウザーが読み込めるスクリプトの配信元を制限する。判定は応答ごとに行い、データベースや利用枠は更新しない。

[モデル](../Verification/DocumentCsp.lean) はHTTPSページ上のスクリプト取得について、ブラウザーが正規化したオリジン（スキーム、ホスト、既定値を補ったポート）を入力とする。

- `same_origin` と `analytics_allowed` は同一オリジンとCloudflare Web Analyticsの配信元を許可する。
- `external_only_analytics` と `other_origin_denied` は、それ以外の配信元を拒否する。`reachable` は許可と拒否の具体例を示す。[変異検査](../mutations/document-csp.json)ではHTTPS、ホスト、443番ポートの各条件を一つずつ外す。

[トップと法務](../../../tests/legal-language.test.ts)・[FAQと公開ページ](../../../tests/public-pages.test.ts) のテストで、Workerが返すヘッダーの許可リストと日英トップだけのWebAssembly許可を照合する。Vite開発サーバーとテキスト応答はこのCSPの対象外。

モデルは配信元を扱う。配信元内のパスやスクリプトの内容、ブラウザーのCSP実装、Cloudflareによるタグ挿入と計測の到達は証明しない。
