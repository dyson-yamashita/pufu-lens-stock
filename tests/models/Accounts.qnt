// 1 は主、2 は追加。0 は指定なし、3 は未許可。2つの会話が独立した選択を保持する。
module Accounts {
  var web: int
  var logins: Set[int]
  var signedOut: Set[int]
  var expectedWeb: int
  // 発行済みの複数連携と、新規の単独連携を区別する。
  var shown: int
  var granted: Set[int]
  var expectedOwner: int
  var linked: bool
  var live: bool
  var chatA: int
  var chatB: int
  var writes: List[int]
  var expected: List[int]

  action start(current: int): bool = all {
    web' = current, logins' = Set(1, 2), signedOut' = Set(), expectedWeb' = current,
    shown' = 0, granted' = Set(), expectedOwner' = 0,
    linked' = true, live' = true,
    chatA' = 0, chatB' = 0, writes' = [], expected' = [],
  }
  // もう1人が個別ログアウトし、候補2件から選び直す状態も検査する。
  action init = any { start(1), start(0) }
  action keepConsent = all {
    shown' = shown, granted' = granted, expectedOwner' = expectedOwner,
  }
  action selectAccount(target: int, fromPicker: bool): bool = {
    // 未選択時のCookieを使う要求は、候補に使用中のキーがあれば確定させない。
    val ok = logins.contains(target) and target != web and (not(fromPicker) or not(logins.contains(web)))
    val valid = Set(1, 2).exclude(signedOut).contains(target)
    val intended = valid and (not(fromPicker) or expectedWeb == 0)
    all {
      keepConsent,
      web' = if (ok) target else web, logins' = logins,
      signedOut' = signedOut, expectedWeb' = if (intended) target else expectedWeb,
      linked' = linked, live' = live,
      chatA' = chatA, chatB' = chatB, writes' = writes, expected' = expected,
    }
  }
  action sameBrowser = all {
    web' = web, logins' = logins, signedOut' = signedOut, expectedWeb' = expectedWeb,
  }
  action changeAccess(revoke: bool): bool = all {
    sameBrowser, keepConsent, linked' = if (revoke) linked else false, live' = if (revoke) false else live,
    chatA' = chatA, chatB' = chatB, writes' = writes, expected' = expected,
  }
  action choose(first: bool, target: int): bool = all {
    sameBrowser, keepConsent, linked' = linked, live' = live,
    chatA' = if (first) target else chatA, chatB' = if (first) chatB else target,
    writes' = writes, expected' = expected,
  }
  action signOut(everyone: bool): bool = all {
    web != 0, keepConsent,
    web' = 0, logins' = if (everyone) Set() else logins.exclude(Set(web)),
    signedOut' = if (everyone) Set(1, 2) else signedOut.union(Set(web)),
    expectedWeb' = 0, linked' = linked, live' = live,
    chatA' = chatA, chatB' = chatB, writes' = writes, expected' = expected,
  }
  action save(id: int, viaWeb: bool): bool = {
    val permitted = if (linked) Set(1, 2) else Set(1)
    val resolved = if (viaWeb) web else id
    val ok = if (viaWeb) web != 0 and id == web else live and permitted.contains(id)
    val intended = if (viaWeb) id == web and logins.contains(id)
      else live and (id == 1 or (id == 2 and linked))
    all {
      sameBrowser, keepConsent, live' = live, linked' = linked,
      chatA' = chatA, chatB' = chatB,
      writes' = if (ok) writes.append(resolved) else writes,
      expected' = if (intended) expected.append(id) else expected,
    }
  }
  action openConsent = all {
    web != 0, sameBrowser, linked' = linked, live' = live,
    chatA' = chatA, chatB' = chatB, writes' = writes, expected' = expected,
    shown' = web, granted' = granted, expectedOwner' = expectedOwner,
  }
  // 0 は全件、それ以外は選択プロジェクトの所有者。古い画面からの追加指定も試す。
  action approve(owner: int, extra: bool): bool = {
    val ok = web != 0 and shown == web and not(extra) and (owner == 0 or owner == web)
    val intended = logins.contains(shown) and expectedWeb == shown and not(extra)
      and Set(0,shown).contains(owner)
    all {
      sameBrowser, linked' = linked, live' = live,
      chatA' = chatA, chatB' = chatB, writes' = writes, expected' = expected,
      shown' = if (ok) 0 else shown,
      granted' = if (ok) Set(web) else granted,
      expectedOwner' = if (intended) shown else expectedOwner,
    }
  }
  action step = {
    nondet id = Set(0,1,2,3).oneOf()
    any {
      selectAccount(id,false), selectAccount(id,true), signOut(false), signOut(true),
      changeAccess(true), changeAccess(false),
      openConsent, approve(id,true), approve(id,false),
      choose(true,id), choose(false,id), save(chatA,false), save(chatB,false), save(id,true),
    }
  }

  val safeAccounts = web == expectedWeb and (web == 0 or logins.contains(web))
    and logins == Set(1, 2).exclude(signedOut) and writes == expected
    and granted == (if (expectedOwner == 0) Set() else Set(expectedOwner))
  run consentTest = start(1).then(openConsent).then(selectAccount(2,false))
    .then(approve(0,false)).expect(granted == Set())
    .then(openConsent).then(approve(0,true)).then(approve(1,false)).expect(granted == Set())
    .then(approve(0,false)).expect(granted == Set(2))
  run signOutTest = start(1).then(choose(true,2)).then(selectAccount(2,false))
    .then(signOut(true)).then(selectAccount(1,true)).then(save(1,true)).then(save(chatA,false))
    .expect(web == 0 and writes == [2])
  run singleLogoutTest = start(1).then(selectAccount(2,false)).then(signOut(false))
    .then(save(1,true)).then(selectAccount(2,true))
    .expect(web == 0 and logins == Set(1) and writes == [])
    .then(selectAccount(1,true)).then(save(1,true)).then(signOut(false))
    .expect(web == 0 and logins == Set() and writes == [1])
  run concurrentPickTest = start(0).then(selectAccount(1,true)).then(selectAccount(2,true))
    .expect(web == 1 and logins == Set(1, 2))
    .then(selectAccount(2,false)).expect(web == 2 and logins == Set(1, 2))
  run twoChatsTest = start(1).then(choose(true,2)).then(choose(false,1))
    .then(save(chatA,false)).then(save(chatB,false)).then(changeAccess(false))
    .then(save(chatA,false)).expect(writes == [2,1])
  run staleTest = start(1).then(selectAccount(2,false))
    .then(save(1,true)).then(save(chatA,false)).expect(web == 2 and logins == Set(1,2) and writes == [])
}
