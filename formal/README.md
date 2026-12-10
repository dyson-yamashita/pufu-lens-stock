# Lean の形式検証

[登録表](targets.json) が境界ID、Leanモジュール、抽象化の前提と未検証事項、実装の照合テストを結び付けます。変更の適用判断は [形式検証の方針](../docs/FORMAL_VERIFICATION.md) を参照してください。

elanをPATHに含め、リポジトリルートで実行します。

```sh
python3 formal/verify.py --check-only
python3 formal/verify.py
python3 formal/verify.py --tests
python3 -m unittest discover -s formal -p 'test_*.py' -v
```

モデルを追加したら、Lakeの既存プロジェクトに置き、対象IDの実装テストと前提を登録し、安全条件に対する変異を指定します。テストはすでにアプリのVitestに含まれます。[CI](../.github/workflows/validate.yml) のLeanジョブが登録・公理依存と変異を検証します。

カーネルの健全性修正が公表されたときはLeanの更新を評価します。許可する公理や信頼する外部依存を増やすときは、検証上何を前提に追加するかをレビューします。
