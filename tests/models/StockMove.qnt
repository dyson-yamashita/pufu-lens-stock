// 本人の2プロジェクト、同じ明示タイトル、要約ありのテキストに限定する。
// source と target は移動直前の本文。空文字は未保存。移動後も比較のため保持する。
module StockMove {
  pure val texts = Set("初稿", "改訂稿")
  // この範囲で保存キーの衝突はないとする。編集版はキーを共有しても記事IDが異なる。
  pure def key(body: str): int = if (body == "初稿") 1 else 2
  var source: str
  var target: str
  var sourceKey: int
  var targetKey: int
  var edited: bool
  var op: str
  var moved: bool

  action init = all {
    source' = "", target' = "", sourceKey' = 0, targetKey' = 0,
    edited' = false, op' = "init", moved' = false,
  }

  action saveSource(body: str): bool = all {
    source == "",
    source' = body, target' = target, sourceKey' = key(body), targetKey' = targetKey,
    edited' = false, op' = "saveSource", moved' = false,
  }

  action saveTarget(body: str): bool = all {
    target == "",
    source' = source, target' = body, sourceKey' = sourceKey, targetKey' = key(body),
    edited' = edited, op' = "saveTarget", moved' = false,
  }

  action edit(body: str): bool = all {
    source != "", body != source,
    source' = body, target' = target, sourceKey' = key(body), targetKey' = targetKey,
    edited' = true, op' = "edit", moved' = false,
  }

  val sameArticleId = sourceKey == targetKey and not(edited)
  val duplicate = sameArticleId or sourceKey == targetKey
  action move(blocked: bool): bool = all {
    source != "", target != "",
    source' = source, target' = target, sourceKey' = sourceKey, targetKey' = targetKey,
    edited' = edited, op' = "move", moved' = not(blocked),
  }

  action advance(blocked: bool): bool = all {
    op != "move",
    any {
      { nondet body = texts.oneOf()
        any { saveSource(body), saveTarget(body), edit(body) }
      },
      move(blocked),
    },
  }

  // 保存キーによる判定、本文を直接比較する仕様、記事IDだけを使う修正前の判定。
  action step = advance(duplicate)
  action stepByContent = advance(source == target)
  action stepByArticleId = advance(sameArticleId)
  val noDuplicate = moved implies (source != target)

  run sharedTest = init.then(saveSource("初稿")).then(saveTarget("初稿"))
    .then(move(duplicate)).expect(not(moved))
  run differentTest = init.then(saveSource("初稿")).then(saveTarget("改訂稿"))
    .then(move(duplicate)).expect(moved)
  run editedDuplicateTest = init.then(saveSource("改訂稿")).then(edit("初稿"))
    .then(saveTarget("初稿")).then(move(duplicate)).expect(not(moved))
}
