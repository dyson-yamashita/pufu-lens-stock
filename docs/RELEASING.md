# リリース手順 / Release procedure

[変更履歴](../CHANGELOG.md)で配布する版を管理します。リリースはソースのスナップショットです。公式サービスの本番反映は従来どおり [main の更新](SPEC.md#github-actionsによる自動デプロイ)で行い、リリース作成時には実行しません。

## リリースを準備する

1. 変更は `CHANGELOG.md` の `Unreleased` に日英で追記します。互換性、移行SQL、必要な設定、公開範囲、費用に影響があれば明記します。
2. リリース用PRでルートの `package.json` の `version` を [SemVer](https://semver.org/lang/ja/) で決めます。初回候補は現在の `0.1.0` です。既存タグの再利用はしません。スキルの版は個別管理です。対象項目を `## 0.1.0 - YYYY-MM-DD` 形式の見出しへ移し、先頭に空の `## Unreleased` を残します。
3. `pnpm run check`、`pnpm run e2e:ci`、[本番ビルドと3つのdry run](SELF_HOSTING.md)を確認します。ビルド出力の `workers/default/assets/licenses/THIRD_PARTY_NOTICES.txt` とフォント、ブランド、スキルの許諾文を確認します。秘密情報やローカルDBを含む作業ディレクトリを配布しません。
4. PRの必須チェックが成功し、メンテナーがマージした後、対象の `main` の完全なコミットSHAと変更履歴、バージョンを照合します。公開の判断はメンテナーが行います。

## タグとGitHub Release

公開が決まったときだけ実行します。リポジトリ直下で対象SHAを指定し、確認した版のリリースノートだけを別ファイルに書き出します。GitHub CLIの認証とタグ・Releaseの作成権限が必要です。

```sh
(
  set -eu
  git fetch origin main --tags
  sha='確認済みのmainの完全なコミットSHA'
  test "$(git rev-parse origin/main)" = "$sha"
  version=$(git show "$sha:package.json" | node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).version')
  tag="v$version"
  notes=$(mktemp)
  trap 'rm -f "$notes"' EXIT
  git show "$sha:CHANGELOG.md" | awk -v v="$version" '/^## / { if (found) exit; found = ($2 == v && $3 == "-"); next } found {print}' > "$notes"
  grep -q '[^[:space:]]' "$notes"
  git tag -a "$tag" "$sha" -m "Pufu Lens $tag"
  git push origin "refs/tags/$tag"
  gh release create "$tag" --verify-tag --draft --title "Pufu Lens $tag" --notes-file "$notes"
)
```

GitHubで下書きのタグ、コミット、説明、ソースアーカイブを確認してから公開します。タグ作成後に下書き作成が失敗した場合、既存タグのSHAを照合し、GitHubの画面でそのタグを選び直します。公開済みのタグは移動・上書きせず、修正は新しい版で配布します。

## English summary

Track changes under **Unreleased**. In a release PR, match the root package version to a dated changelog section and document any migration or configuration changes. Run the checks, browser tests and deployment dry runs above. After approval and merge, verify the exact main commit and its CI results. The commands above push an annotated `vX.Y.Z` tag and create a draft GitHub Release from that section. Review the draft and source archives before publishing. Never retarget a published tag. The service deploys on main updates independently of GitHub Releases.
