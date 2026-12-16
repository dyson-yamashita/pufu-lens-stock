// 通常の問いでは版、振り返りでは生成世代と本文を照合して保存する。
// 本文の値は3種類。新しい版の衝突はないものとする。
module QuestionEdit {
  type Row = { body: int, rev: int, queued: bool, approved: bool, edited: bool }
  var reflection: bool
  var row: Row
  var draft: Row
  var before: Row
  var accepted: bool

  action start(isReflection: bool): bool = {
    val initial = { body: 1, rev: 1, queued: false, approved: not(isReflection), edited: false }
    all {
      reflection' = isReflection, row' = initial, before' = initial, draft' = initial,
      accepted' = false,
    }
  }
  action init = any { start(false), start(true) }

  def written(body: int): Row = {
    ...row, body: body, rev: if (reflection) row.rev else row.rev + 1,
    approved: false, edited: true,
  }

  action advance(afterRow: Row, snapshot: Row, saved: bool): bool = all {
    reflection' = reflection, before' = row, row' = afterRow, draft' = snapshot,
    accepted' = saved,
  }

  action open = all { not(row.queued), advance(row, row, false) }
  action save(body: int): bool = {
    val current = draft.rev == row.rev and (not(reflection) or draft.body == row.body)
    val ok = not(row.queued) and current
    all {
      body != draft.body,
      advance(if (ok) written(body) else row, draft, ok),
    }
  }
  action otherEdit(body: int): bool = all {
    not(row.queued), body != row.body, advance(written(body), draft, false),
  }
  action approval = all {
    not(reflection), not(row.queued),
    advance({ ...row, approved: not(row.approved), rev: row.rev + 1 }, draft, false),
  }
  // 通常の問いでは短文のメモ変更による再生成。振り返りでは明示的な再生成。
  action queue = all {
    not(row.queued), reflection or not(row.edited),
    advance({ ...row, rev: row.rev + 1, queued: true, approved: false }, draft, false),
  }
  action complete(body: int): bool = all {
    row.queued, advance({ ...row, queued: false, body: body, edited: false }, draft, false),
  }
  action step = {
    nondet body = Set(1, 2, 3).oneOf()
    any { open, save(body), otherEdit(body), approval, queue, complete(body) }
  }

  val safeEdit = and {
    accepted implies (not(before.queued) and before.rev == draft.rev and before.body == draft.body
      and row.body != before.body and not(row.approved)),
    (not(reflection) and before.edited) implies (not(row.queued) and row.edited),
  }

  run staleTest = start(true).then(otherEdit(2)).then(save(3))
    .expect(not(accepted) and row.body == 2)
  run regeneratedTest = start(true).then(queue).then(complete(1)).then(save(2))
    .expect(not(accepted) and row.body == 1)
  run reopenTest = start(false).then(approval).then(save(2)).expect(not(accepted))
    .then(open).then(save(2)).expect(accepted and row.body == 2 and not(row.approved))
}
