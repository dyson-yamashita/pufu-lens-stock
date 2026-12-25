// 関連編集欄の1種類分。1,4が選択済み。候補の取得完了後の表示を2件ずつで検査する。
// quint verify tests/models/PufuRelations.qnt --backend=apalache --invariant=safeFilter --max-steps=6
module PufuRelations {
  var expanded: bool
  var filtered: bool
  var page: int
  var scrolled: bool
  var changedPage: bool
  var selected: Set[int]

  val rows = if (filtered) Set(2, 3) else if (page == 1) Set(1, 2) else Set(3, 4)
  val candidates = if (expanded) rows.exclude(selected) else Set()
  val visible = selected.union(candidates)

  action init = all {
    expanded' = false, filtered' = false, page' = 1, selected' = Set(1, 4),
    scrolled' = false, changedPage' = false,
  }

  action display(show: bool, narrow: bool, number: int, scroll: bool): bool = all {
    expanded' = show, filtered' = narrow, page' = number, selected' = selected,
    scrolled' = scroll, changedPage' = (page != number or filtered != narrow),
  }
  action toggle = display(not(expanded), filtered, page, scrolled)
  action search = all { expanded, display(true, not(filtered), 1, false) }
  action scrollDown = all { expanded, display(true, filtered, page, true) }
  action nextPage = all { expanded, not(filtered), page == 1, display(true, false, 2, false) }
  action previousPage = all { expanded, page == 2, display(true, false, 1, false) }

  action step = any { toggle, search, scrollDown, nextPage, previousPage }

  val safeFilter = and {
    Set(1, 4).subseteq(visible), selected == Set(1, 4),
    selected.intersect(candidates) == Set(),
    not(expanded) implies visible == selected,
    filtered implies page == 1,
    changedPage implies not(scrolled),
  }

  run browseTest = init.then(toggle).then(scrollDown).then(nextPage)
    .expect(visible == Set(1, 3, 4) and not(scrolled))
    .then(search).then(toggle).expect(visible == Set(1, 4) and page == 1)
}
