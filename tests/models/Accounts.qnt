// 1 は主、2 は追加。0 は指定なし、3 は未許可。2つの会話が独立した選択を保持する。
module Accounts {
  var web: int
  var logins: Set[int]
  var linked: bool
  var live: bool
  var chatA: int
  var chatB: int
  var writes: List[int]
  var expected: List[int]

  action init = all {
    web' = 1, logins' = Set(1, 2), linked' = true, live' = true,
    chatA' = 0, chatB' = 0, writes' = [], expected' = [],
  }
  action change(target: int, leave: bool, revoke: bool, unlink: bool): bool = {
    val ok = logins.contains(target) and target != web
    all {
      web' = if (ok) target else web,
      logins' = if (ok and leave) logins.exclude(Set(web)) else logins,
      linked' = (linked and not(unlink)), live' = (live and not(revoke)),
      chatA' = chatA, chatB' = chatB, writes' = writes, expected' = expected,
    }
  }
  action choose(first: bool, target: int): bool = all {
    web' = web, logins' = logins, linked' = linked, live' = live,
    chatA' = if (first) target else chatA, chatB' = if (first) chatB else target,
    writes' = writes, expected' = expected,
  }
  action signOut = all {
    web' = 0, logins' = Set(), linked' = linked, live' = live,
    chatA' = chatA, chatB' = chatB, writes' = writes, expected' = expected,
  }
  action save(id: int, viaWeb: bool): bool = {
    val permitted = if (linked) Set(1, 2) else Set(1)
    val resolved = if (viaWeb) web else id
    val ok = if (viaWeb) web != 0 and id == web else live and permitted.contains(id)
    val intended = if (viaWeb) id == web and logins.contains(id)
      else live and (id == 1 or (id == 2 and linked))
    all {
      web' = web, logins' = logins, live' = live, linked' = linked,
      chatA' = chatA, chatB' = chatB,
      writes' = if (ok) writes.append(resolved) else writes,
      expected' = if (intended) expected.append(id) else expected,
    }
  }
  action step = {
    nondet id = Set(0,1,2,3).oneOf()
    any {
      change(id,false,false,false), change(id,true,false,false), signOut,
      change(web,false,true,false), change(web,false,false,true),
      choose(true,id), choose(false,id), save(chatA,false), save(chatB,false), save(id,true),
    }
  }

  val safeAccounts = (if (web == 0) logins == Set() else logins.contains(web)) and writes == expected
  run signOutTest = init.then(choose(true,2)).then(change(2,false,false,false))
    .then(signOut).then(change(1,false,false,false)).then(save(1,true)).then(save(chatA,false))
    .expect(web == 0 and writes == [2])
  run twoChatsTest = init.then(choose(true,2)).then(choose(false,1))
    .then(save(chatA,false)).then(save(chatB,false)).then(change(1,false,false,true))
    .then(save(chatA,false)).expect(writes == [2,1])
  run staleTest = init.then(change(2,true,false,false)).then(change(1,false,false,false))
    .then(save(1,true)).then(save(chatA,false)).expect(web == 2 and writes == [])
}
