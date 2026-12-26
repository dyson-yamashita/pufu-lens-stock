// 1 は主、2 は追加。0 は指定なし、3 は未許可。2つの会話が独立した選択を保持する。
module Accounts {
  var web: int
  var logins: Set[int]
  var signedOut: Set[int]
  var choosing: bool
  var linked: bool
  var live: bool
  var chatA: int
  var chatB: int
  var writes: List[int]
  var expected: List[int]

  action init = all {
    web' = 1, logins' = Set(1, 2), signedOut' = Set(), choosing' = false,
    linked' = true, live' = true,
    chatA' = 0, chatB' = 0, writes' = [], expected' = [],
  }
  action selectAccount(target: int): bool = {
    val ok = logins.contains(target) and target != web
    all {
      web' = if (ok) target else web, logins' = logins,
      signedOut' = signedOut, choosing' = (choosing and not(ok)),
      linked' = linked, live' = live,
      chatA' = chatA, chatB' = chatB, writes' = writes, expected' = expected,
    }
  }
  action sameBrowser = all {
    web' = web, logins' = logins, signedOut' = signedOut, choosing' = choosing,
  }
  action changeAccess(revoke: bool): bool = all {
    sameBrowser, linked' = if (revoke) linked else false, live' = if (revoke) false else live,
    chatA' = chatA, chatB' = chatB, writes' = writes, expected' = expected,
  }
  action choose(first: bool, target: int): bool = all {
    sameBrowser, linked' = linked, live' = live,
    chatA' = if (first) target else chatA, chatB' = if (first) chatB else target,
    writes' = writes, expected' = expected,
  }
  action signOut(everyone: bool): bool = all {
    web != 0,
    web' = 0, logins' = if (everyone) Set() else logins.exclude(Set(web)),
    signedOut' = if (everyone) Set(1, 2) else signedOut.union(Set(web)),
    choosing' = true, linked' = linked, live' = live,
    chatA' = chatA, chatB' = chatB, writes' = writes, expected' = expected,
  }
  action save(id: int, viaWeb: bool): bool = {
    val permitted = if (linked) Set(1, 2) else Set(1)
    val resolved = if (viaWeb) web else id
    val ok = if (viaWeb) web != 0 and id == web else live and permitted.contains(id)
    val intended = if (viaWeb) id == web and logins.contains(id)
      else live and (id == 1 or (id == 2 and linked))
    all {
      sameBrowser, live' = live, linked' = linked,
      chatA' = chatA, chatB' = chatB,
      writes' = if (ok) writes.append(resolved) else writes,
      expected' = if (intended) expected.append(id) else expected,
    }
  }
  action step = {
    nondet id = Set(0,1,2,3).oneOf()
    any {
      selectAccount(id), signOut(false), signOut(true),
      changeAccess(true), changeAccess(false),
      choose(true,id), choose(false,id), save(chatA,false), save(chatB,false), save(id,true),
    }
  }

  val safeAccounts = (if (choosing) web == 0 else logins.contains(web))
    and logins == Set(1, 2).exclude(signedOut) and writes == expected
  run signOutTest = init.then(choose(true,2)).then(selectAccount(2))
    .then(signOut(true)).then(selectAccount(1)).then(save(1,true)).then(save(chatA,false))
    .expect(web == 0 and writes == [2])
  run singleLogoutTest = init.then(selectAccount(2)).then(signOut(false))
    .then(save(1,true)).then(selectAccount(2))
    .expect(web == 0 and logins == Set(1) and writes == [])
    .then(selectAccount(1)).then(save(1,true)).then(signOut(false))
    .expect(web == 0 and logins == Set() and writes == [1])
  run twoChatsTest = init.then(choose(true,2)).then(choose(false,1))
    .then(save(chatA,false)).then(save(chatB,false)).then(changeAccess(false))
    .then(save(chatA,false)).expect(writes == [2,1])
  run staleTest = init.then(selectAccount(2))
    .then(save(1,true)).then(save(chatA,false)).expect(web == 2 and logins == Set(1,2) and writes == [])
}
