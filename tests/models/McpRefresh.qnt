// 一つの認可。時刻は分単位で、トークンを発行順の番号で表す。0 は未発行。
module McpRefresh {
  pure val ttl = 30 * 24 * 60
  var now: int
  var expires: int
  var last: int
  var current: int
  var previous: int
  var offline: bool
  var revoked: bool

  action init = all {
    now' = 0, expires' = ttl, last' = 0,
    current' = 1, previous' = 0, offline' = true, revoked' = false,
  }

  action change(minutes: int, allow: bool, revoke: bool): bool = all {
    now' = now + minutes, offline' = allow, revoked' = (revoked or revoke),
    expires' = expires, last' = last, current' = current, previous' = previous,
  }

  action refresh(token: int): bool = {
    val known = token == current or (previous != 0 and token == previous)
    val accepted = known and offline and not(revoked) and now + 1 <= expires
    // 仕様上の最終更新は、発行済みで許可された世代の期限内の使用だけで進む。
    val allowed = token > 0 and Set(current, previous).contains(token)
      and offline and not(revoked) and now - last < ttl
    all {
      now' = now, offline' = offline, revoked' = revoked,
      expires' = if (accepted) now + ttl else expires,
      current' = if (accepted) current + 1 else current,
      previous' = if (accepted) token else previous,
      last' = if (allowed) now else last,
    }
  }

  action step = any {
    change(1, offline, false), change(ttl - 1, offline, false), change(ttl, offline, false),
    change(0, not(offline), false), change(0, false, true),
    refresh(current), refresh(previous), refresh(1),
  }

  val safeRefresh = expires == last + ttl and previous < current

  run retryTest = init.then(change(ttl - 1, true, false)).then(refresh(1))
    .then(refresh(1)).then(change(2, true, false)).then(refresh(3))
    .then(refresh(1)).expect(current == 4 and previous == 3 and expires == 2 * ttl + 1)

  run idleTest = init.then(change(ttl, true, false)).then(refresh(1))
    .expect(current == 1 and expires == ttl)
}
