// 本人の2プロジェクト、同じ明示タイトル、要約ありのテキストに限定する。
// source と target は移動前の本文。空文字は未保存。移動後も比較のため保持する。
module StockMove {
  pure val texts = Set("初稿", "改訂稿")
  var source: str
  var target: str
  var edited: bool
  var op: str
  var moved: bool

  action init = all {
    source' = "", target' = "", edited' = false, op' = "init", moved' = false,
  }

  action saveSource(body: str): bool = all {
    source == "",
    source' = body, target' = target, edited' = false, op' = "saveSource", moved' = false,
  }

  action saveTarget(body: str): bool = all {
    target == "",
    source' = source, target' = body, edited' = edited, op' = "saveTarget", moved' = false,
  }

  // 本文変更は別の識別子を付け、共有中なら記事を分岐する。
  action edit(body: str): bool = all {
    source != "", body != source,
    source' = body, target' = target, edited' = true, op' = "edit", moved' = false,
  }

  // 新規保存同士の同じ本文は記事IDを共有。編集後は通常保存の記事とは別ID。
  val sameArticleId = source == target and not(edited)
  action move(compareContent: bool): bool = all {
    source != "", target != "",
    source' = source, target' = target, edited' = edited, op' = "move",
    moved' = not(if (compareContent) source == target else sameArticleId),
  }

  action advance(compareContent: bool): bool = all {
    op != "move",
    any {
      { nondet body = texts.oneOf()
        any { saveSource(body), saveTarget(body), edit(body) }
      },
      move(compareContent),
    },
  }

  // 現行の移動処理と、保存時と同様に内容を比較した場合を同じ条件で検査する。
  action step = advance(false)
  action stepByContent = advance(true)
  val noDuplicate = moved implies (source != target)

  run sharedTest = init.then(saveSource("初稿")).then(saveTarget("初稿"))
    .then(move(false)).expect(not(moved))
  run differentTest = init.then(saveSource("初稿")).then(saveTarget("改訂稿"))
    .then(move(false)).expect(moved)
  run editedDuplicateByContentTest = init.then(saveSource("改訂稿")).then(edit("初稿"))
    .then(saveTarget("初稿")).then(move(true)).expect(not(moved))
}
