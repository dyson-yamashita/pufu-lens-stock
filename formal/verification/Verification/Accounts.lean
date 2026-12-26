import Std

namespace Verification.Accounts

-- A session is found only through a token presented by this browser.
structure Login where
  owner : Nat
  expires : Nat
  deriving DecidableEq

def switch (current requested now : Nat) (origin browser pageMatches : Bool)
    (saved : Option Login) : Nat :=
  match saved with
  | none => current
  | some s => if origin && browser && pageMatches && s.owner == requested && now < s.expires
              then s.owner else current

theorem web_switch (a b t : Nat) :
    switch a b t true true true (some ⟨b,t+1⟩) = b := by
  simp [switch]

theorem web_rejected (a b t : Nat) (o w m : Bool) (s : Login)
    (h : o = false ∨ w = false ∨ m = false ∨ s.owner ≠ b ∨ s.expires ≤ t) :
    switch a b t o w m (some s) = a := by
  simp only [switch]
  split
  · rename_i e
    simp at e
    grind
  · rfl

theorem missing_session (a b t : Nat) (o w m : Bool) :
    switch a b t o w m none = a := by rfl

-- When no session is active in the request, the commit must check every
-- presented token, including any that a concurrent request already activated.
def canPick (presented active : List Nat) : Bool :=
  active.all (fun token => !(presented.contains token))

theorem picker_guard (presented active : List Nat) :
    canPick presented active = true ↔ ∀ t ∈ active, t ∉ presented := by
  simp [canPick]

theorem picker_examples :
    canPick [1,2] [3] = true ∧ canPick [1,2] [1,3] = false := by decide

-- The token identity survives switching. Both active and standby keys are revoked.
def signOut (tokens : List Nat) (sessions : List (Nat × Bool)) : List (Nat × Bool) :=
  sessions.filter (fun key => !(tokens.contains key.1))

theorem sign_out_both (ts : List Nat) (ss : List (Nat × Bool)) (key : Nat × Bool) :
    key ∈ signOut ts ss ↔ key ∈ ss ∧ key.1 ∉ ts := by
  simp [signOut]

-- false denotes an active key, true a standby key. Only unexpired rows are modeled.
-- DELETE must still match the authenticated active key at commit time.
def signOutCurrent (token : Nat) (ss : List (Nat × Bool)) :
    Option (List (Nat × Bool)) :=
  if (token, false) ∈ ss then some (ss.filter (fun k => k != (token, false))) else none

theorem current_only (token : Nat) (ss : List (Nat × Bool)) (key : Nat × Bool)
    (h : (token, false) ∈ ss) :
    ∃ after, signOutCurrent token ss = some after ∧
      (key ∈ after ↔ key ∈ ss ∧ key ≠ (token, false)) := by
  simp [signOutCurrent, h]

theorem current_stale (token : Nat) (ss : List (Nat × Bool))
    (h : (token, false) ∉ ss) : signOutCurrent token ss = none := by
  simp [signOutCurrent, h]

-- The remaining account stays in standby. A late request cannot sign out a switched session.
theorem current_examples :
    signOutCurrent 1 [(1,false),(2,true)] = some [(2,true)] ∧
    signOutCurrent 1 [(1,true),(2,false)] = none ∧
    signOutCurrent 2 [(2,false)] = some [] := by decide

-- For an extra account, intersect the rendered choices with fresh browser and project checks.
def consent (shown selected live registered owned active : Bool) : Bool :=
  shown && selected && live && registered && owned && active

theorem consent_iff (s c l r o a : Bool) :
    consent s c l r o a = true ↔
      s = true ∧ c = true ∧ l = true ∧ r = true ∧ o = true ∧ a = true := by
  simp [consent, and_assoc]

-- A lookup is local to a verified grant. The endpoint checks the destination again.
structure Target where
  account : Nat
  allowed : List Nat
  deriving DecidableEq

def route (multi : Bool) (primary : Target) (available : Nat → Option Target)
    (key : Option Nat) : Option Target :=
  match multi,key with
  | true,some k => available k
  | false,none => some primary
  | _,_ => none

def write (target : Option Target) (grantLive scope : Bool) (owner project : Nat)
    (before : List Nat) : List Nat :=
  match target with
  | none => before
  | some t =>
    if grantLive && scope && t.account == owner && t.allowed.contains project
    then t.account :: before else before

theorem no_fallback (p : Target) (lookup : Nat → Option Target)
    (key : Nat) (h : lookup key = none) :
    route true p lookup none = none ∧ route true p lookup (some key) = none ∧
    route false p lookup (some key) = none ∧ route false p lookup none = some p := by
  simp [route, h]

theorem write_exactly (p : Target) (lookup : Nat → Option Target)
    (key : Nat) (t : Target) (h : lookup key = some t)
    (g s : Bool) (owner project : Nat) (before : List Nat) :
    write (route true p lookup (some key)) g s owner project before =
      if g = true ∧ s = true ∧ t.account = owner ∧ project ∈ t.allowed
      then owner :: before else before := by
  simp [route,h,write,and_assoc]
  split <;> simp_all

theorem unavailable (g s : Bool) (o j : Nat) (before : List Nat) :
    write none g s o j before = before := by rfl

theorem reachable :
    switch 1 2 4 true true true (some ⟨2,5⟩) = 2 ∧
    switch 1 2 5 true true true (some ⟨2,5⟩) = 1 ∧
    consent true true true true true true = true ∧
    consent true false true true true true = false ∧
    write (some ⟨2,[3]⟩) true true 2 3 [1] = [2,1] ∧
    write (some ⟨2,[3]⟩) true true 1 3 [1] = [1] := by decide

end Verification.Accounts
