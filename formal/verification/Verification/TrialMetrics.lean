import Std

namespace Verification.TrialMetrics

inductive Event where
  | entry | started | editing | applied | loginApplied | loginUnapplied
  deriving DecidableEq

-- Only the anonymous UI has these controls. The receiver cannot infer a session.
def send (enabled anonymous first : Bool) (event : Event) : Option Event :=
  if enabled && anonymous && first then some event else none

theorem signed_in (enabled first : Bool) (event : Event) :
    send enabled false first event = none := by
  simp [send]

theorem repeated (enabled anonymous : Bool) (event : Event) :
    send enabled anonymous false event = none := by
  simp [send]

structure Request where
  enabled : Bool
  post : Bool
  exactUrl : Bool
  sameOriginMetadata : Bool
  expectedOrNullOrigin : Bool
  cookie : Bool
  auth : Bool
  referrer : Bool
  media : Bool
  encoded : Bool
  bytes : Nat
  decoded : Option Event
  withinLimit : Bool

structure State where
  counts : Nat → Event → Nat
  business : Nat

def receive (r : Request) (day : Nat) (s : State) : State :=
  if r.enabled && r.post && r.exactUrl && r.sameOriginMetadata && r.expectedOrNullOrigin &&
      !r.cookie && !r.auth && !r.referrer && r.media && !r.encoded &&
      decide (r.bytes ≤ 48) && r.withinLimit then
    match r.decoded with
    | none => s
    | some e => { s with counts := fun d k =>
        if d = day ∧ k = e then s.counts d k + 1 else s.counts d k }
  else s

theorem rejected (r : Request) (d : Nat) (s : State)
    (h : r.enabled = false ∨ r.post = false ∨ r.exactUrl = false ∨
      r.sameOriginMetadata = false ∨ r.expectedOrNullOrigin = false ∨
      r.cookie = true ∨ r.auth = true ∨ r.referrer = true ∨ r.media = false ∨
      r.encoded = true ∨ r.bytes > 48 ∨ r.withinLimit = false ∨ r.decoded = none) :
    receive r d s = s := by
  unfold receive
  split
  · rename_i accepted
    simp only [Bool.and_eq_true, Bool.not_eq_true', decide_eq_true_eq] at accepted
    have absent : r.decoded = none := by
      rcases h with h|h|h|h|h|h|h|h|h|h|h|h|h <;> first | assumption | omega | simp_all
    rw [absent]
  · rfl

theorem business_preserved (r : Request) (day : Nat) (s : State) :
    (receive r day s).business = s.business := by
  unfold receive
  split
  · split <;> rfl
  · rfl

def valid (event : Event) : Request :=
  ⟨true, true, true, true, true, false, false, false, true, false, 13, some event, true⟩

theorem counted (d day : Nat) (k e : Event) (s : State) :
    (receive (valid e) day s).counts d k =
    if d = day ∧ k = e then s.counts d k + 1 else s.counts d k := by
  rfl

def cleanup (today : Nat) (s : State) : State :=
  { s with counts := fun d k => if d < today - 89 then 0 else s.counts d k }

theorem expired (s : State) (today d : Nat) (k : Event) (h : d + 90 ≤ today) :
    (cleanup today s).counts d k = 0 := by
  exact ite_eq_left (by omega : d < today - 89)

theorem retained (s : State) (today d : Nat) (k : Event) (h : today < d + 90) :
    (cleanup today s).counts d k = s.counts d k := by
  exact ite_eq_right (by omega : ¬ d < today - 89)

theorem reachable (s : State) :
    send true true true .started = some .started ∧
    (receive (valid .started) 1 s).counts 1 .started = s.counts 1 .started + 1 ∧
    receive { valid .started with cookie := true } 1 s = s := by
  exact ⟨rfl, rfl, rfl⟩

end Verification.TrialMetrics
