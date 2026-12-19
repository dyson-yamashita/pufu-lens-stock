// 1,2は本人、3は他人。全件許可と個別許可を切り替え、要求ごとに対象を解決する。
module ProjectArchive {
  pure val owned = Set(1, 2)
  var archived: Set[int]
  var grant: Set[int]
  var available: Set[int]
  var expected: Set[int]
  var confirming: int  // 0 は確認画面を閉じた状態

  pure def resolve(ids: Set[int], hidden: Set[int]): Set[int] =
    ids.filter(id => owned.contains(id) and not(hidden.contains(id)))

  action start(ids: Set[int]): bool = all {
    archived' = Set(), grant' = ids, available' = resolve(ids, Set()),
    expected' = owned.intersect(ids), confirming' = 0,
  }
  action init = any { start(owned), start(Set(1)), start(Set(2)) }

  action change(id: int, hide: bool): bool = {
    val hidden = if (hide) archived.union(Set(id)) else archived.exclude(Set(id))
    val newArchive = if (owned.contains(id)) hidden else archived
    all {
      archived' = newArchive, grant' = grant, available' = resolve(grant, newArchive),
      confirming' = 0,
      expected' = if (hide) expected.exclude(Set(id))
        else if (grant.contains(id)) expected.union(Set(id)) else expected,
    }
  }

  action changeGrant(ids: Set[int]): bool = all {
    ids == owned or ids.intersect(archived) == Set(),
    archived' = archived, grant' = ids, available' = resolve(ids, archived),
    expected' = ids.exclude(archived), confirming' = confirming,
  }

  action dialog(id: int): bool = all {
    confirming' = id, archived' = archived, grant' = grant,
    available' = available, expected' = expected,
  }
  action open(id: int): bool = all {
    confirming == 0, owned.contains(id), not(archived.contains(id)), dialog(id),
  }
  action cancel = all { confirming != 0, dialog(0) }
  action confirm = all { confirming != 0, change(confirming, true) }

  action step = {
    nondet id = Set(1, 2, 3).oneOf()
    any {
      open(id), cancel, confirm,
      // ダイアログを介さない既存のAPI直接指定と再送も検査する。
      all { confirming == 0, any { change(id, true), change(id, false) } },
      changeGrant(owned), changeGrant(Set(1)), changeGrant(Set(2)),
    }
  }

  val safeArchive = and {
    archived.subseteq(owned), available == expected,
    available.intersect(archived) == Set(), available.subseteq(grant),
    confirming != 0 implies (owned.contains(confirming) and not(archived.contains(confirming))),
  }

  run confirmationTest = start(owned).then(open(1)).then(cancel)
    .expect(archived == Set() and available == owned)
    .then(open(2)).then(confirm)
    .expect(archived == Set(2) and available == Set(1) and confirming == 0)
  run lastTest = start(Set(1)).then(change(1, true)).then(change(1, true))
    .expect(available == Set()).then(change(1, false)).expect(available == Set(1))
  run changedTest = start(owned).then(change(1, true)).then(changeGrant(Set(2)))
    .then(change(1, false)).expect(available == Set(2))
}
