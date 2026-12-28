// One anonymous page. Counters represent attempts, including failed sends.
module TrialMetrics {
  var shown: int
  var editing: int
  var applied: int
  var withEdit: int
  var withoutEdit: int
  var everChanged: bool
  var loginAfterChange: bool

  action init = all {
    shown' = 1, editing' = 0, applied' = 0, withEdit' = 0, withoutEdit' = 0,
    everChanged' = false, loginAfterChange' = false,
  }
  pure def once(n: int, emit: bool): int = if (emit and n == 0) n + 1 else n

  action act(op: str): bool = {
    val change = op == "apply"
    val login = op == "login" and withEdit + withoutEdit == 0
    all {
      shown' = once(shown, op == "render" or op == "reset"),
      editing' = once(editing, op == "edit" or change),
      applied' = once(applied, change),
      withEdit' = once(withEdit, login and applied == 1),
      withoutEdit' = once(withoutEdit, login and applied == 0),
      everChanged' = (everChanged or change),
      loginAfterChange' = if (login) everChanged else loginAfterChange,
    }
  }
  action step = {
    nondet op = Set("render", "reset", "edit", "cancel", "unchanged", "apply", "login").oneOf()
    act(op)
  }
  val safeTrial = and {
    shown == 1, editing <= 1, applied <= editing,
    applied == (if (everChanged) 1 else 0),
    withEdit + withoutEdit <= 1,
    withEdit == (if (loginAfterChange) 1 else 0),
  }
  run resetTest = init.then(act("apply")).then(act("reset")).then(act("login"))
    .then(act("login")).expect(withEdit == 1 and applied == 1 and safeTrial)
  run cancelTest = init.then(act("edit")).then(act("cancel")).then(act("unchanged"))
    .then(act("login")).then(act("apply")).then(act("login"))
    .expect(withoutEdit == 1 and safeTrial)
}
