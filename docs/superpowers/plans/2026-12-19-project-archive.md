# プロジェクトのアーカイブ実装計画

**目的**　プロジェクトをサイドバーの一段下へ移し、MCPの操作と候補から除外する。復元後はその時点の連携設定に従う。

**設計**　D1のプロジェクトに状態を保存し、本人のWebセッションでのみ変更する。許可IDそのものを削除すると個別許可を復元できないため、MCP要求ごとに許可範囲と未アーカイブの所有プロジェクトの積集合を使う。公開設定・全体の一覧に表示する設定・メモリ・自動処理は維持する。

## 手順

- [ ] tests/project-archive.test.ts で既存プロジェクト、他人の拒否、再送、復元を確認する。0070の移行と server/api/routes/projects.ts に PATCH /api/v1/projects/:id/archive （archived は真偽値）を追加。Webのみ include_archived=true で両方取得する。
- [ ] 実OAuth経路で全件・個別・空集合・復元を検査し、server/mcp の認可・設定と要求時の絞り込みを変更する。全件許可でも残り1件を明示指定扱いにしない。pnpm run test tests/project-archive.test.ts とMCP関連テストを通す。
- [ ] packages/e2e に通常一覧→設定→アーカイブ→再読込→展開→復元を追加し、AppSidebar・ProjectForm・日英案内を更新する。0件時の入口非表示も両画面幅で確認する。
- [ ] B03のLeanモデル・変異検出とQuintの操作列で権限と復元を確認する。python3 formal/verify.py、型・lint・テスト・ビルド・関連E2E、監査と独立レビューを経てPRのCIを確認する。
