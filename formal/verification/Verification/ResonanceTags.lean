namespace Verification.ResonanceTags

structure Gate where
  sameOrigin : Bool
  publicIdMatches : Bool
  projectPublic : Bool
  targetInProject : Bool
  targetPublic : Bool
  phasePublic : Bool
  sourceMatches : Bool
  deriving DecidableEq

structure Session where
  current : Bool
  registered : Bool
  deriving DecidableEq

structure Source where
  input : Nat
  privateInput : Nat
  fingerprint : Nat
  deriving DecidableEq

def permitted (g : Gate) : Prop :=
  g.sameOrigin = true ∧ g.publicIdMatches = true ∧ g.projectPublic = true ∧
    g.targetInProject = true ∧ g.targetPublic = true ∧ g.phasePublic = true

instance (g : Gate) : Decidable (permitted g) :=
  inferInstanceAs (Decidable (_ ∧ _ ∧ _ ∧ _ ∧ _ ∧ _))

structure CacheEntry where
  fingerprint : Nat
  tags : Nat
  attempt : Nat
  deriving DecidableEq

def cached (g : Gate) (source : Source) (entry : CacheEntry) : Option Nat :=
  if permitted g ∧ entry.fingerprint = source.fingerprint then some entry.tags else none

theorem cache_requires_public_current (g : Gate) (source : Source) (entry : CacheEntry) (tags : Nat)
    (h : cached g source entry = some tags) :
    permitted g ∧ entry.fingerprint = source.fingerprint ∧ entry.tags = tags := by
  by_cases ok : permitted g ∧ entry.fingerprint = source.fingerprint
  · exact ⟨ok.1, ok.2, by simpa [cached, ok] using h⟩
  · simp [cached, ok] at h

/-- Polling may expose only the result produced by the requested attempt. -/
def checked (g : Gate) (source : Source) (entry : CacheEntry) (attempt : Nat) : Option Nat :=
  if entry.attempt = attempt then cached g source entry else none

theorem check_requires_attempt (g : Gate) (source : Source) (entry : CacheEntry) (attempt tags : Nat)
    (h : checked g source entry attempt = some tags) : entry.attempt = attempt := by
  by_cases same : entry.attempt = attempt
  · exact same
  · simp [checked, same] at h

structure Lease where
  token : Nat
  fingerprint : Nat
  expires : Nat
  deriving DecidableEq

structure State where
  entry : Option CacheEntry
  lease : Option Lease
  calls : Nat
  running : Nat
  business : Nat
  deriving DecidableEq

def slotFree (state : State) (now : Nat) : Bool :=
  match state.lease with
  | none => true
  | some lease => lease.expires <= now

def mayStart (g : Gate) (s : State) (session : Session) (maximum concurrent now : Nat) : Prop :=
  permitted g ∧ session.current = true ∧ session.registered = true ∧
    s.calls < maximum ∧ s.running < concurrent ∧ slotFree s now = true ∧ g.sourceMatches = true

instance (g : Gate) (s : State) (session : Session) (maximum concurrent now : Nat) :
    Decidable (mayStart g s session maximum concurrent now) :=
  inferInstanceAs (Decidable (_ ∧ _ ∧ _ ∧ _ ∧ _ ∧ _ ∧ _))

/-- Model of the successful D1 reservation. Cache hits and status checks do not enter it. -/
def start (g : Gate) (source : Source) (s : State) (session : Session)
    (maximum concurrent now token : Nat) : State × Option Nat :=
  if mayStart g s session maximum concurrent now then
    ({ s with
        calls := s.calls + 1
        running := s.running + 1
        lease := some ⟨token, source.fingerprint, now + 60⟩ }, some source.input)
  else (s, none)

theorem start_refusal_preserves (g : Gate) (source : Source) (s : State) (session : Session)
    (maximum concurrent now token : Nat) (h : ¬ mayStart g s session maximum concurrent now) :
    start g source s session maximum concurrent now token = (s, none) := by simp [start, h]

theorem start_requires_public_projection (g : Gate) (source : Source) (s : State) (session : Session)
    (maximum concurrent now token input : Nat)
    (h : (start g source s session maximum concurrent now token).2 = some input) :
    mayStart g s session maximum concurrent now ∧ input = source.input := by
  by_cases ok : mayStart g s session maximum concurrent now
  · exact ⟨ok, by simpa [start, ok] using h.symm⟩
  · simp [start, ok] at h

theorem start_preserves_business (g : Gate) (source : Source) (s : State) (session : Session)
    (maximum concurrent now token : Nat) :
    (start g source s session maximum concurrent now token).1.business = s.business := by
  unfold start
  split <;> rfl

/-- If the completion is refused, only the caller's own lease may be released. -/
def finish (g : Gate) (current : Source) (s : State) (lease : Lease)
    (now tags : Nat) : State × Option Nat :=
  if s.lease = some lease then
    let released := { s with lease := none, running := s.running - 1 }
    if permitted g ∧ current.fingerprint = lease.fingerprint ∧ now < lease.expires then
      ({ released with entry := some ⟨current.fingerprint, tags, lease.token⟩ }, some tags)
    else (released, none)
  else (s, none)

theorem finish_requires_current_authority (g : Gate) (current : Source) (s : State) (lease : Lease)
    (now tags : Nat) (h : (finish g current s lease now tags).2 = some tags) :
    s.lease = some lease ∧ permitted g ∧ current.fingerprint = lease.fingerprint ∧ now < lease.expires := by
  by_cases owns : s.lease = some lease
  · by_cases ok : permitted g ∧ current.fingerprint = lease.fingerprint ∧ now < lease.expires
    · exact ⟨owns, ok⟩
    · simp [finish, owns, ok] at h
  · simp [finish, owns] at h

theorem refused_finish_preserves_entry (g : Gate) (current : Source) (s : State) (lease : Lease)
    (now tags : Nat) (h : (finish g current s lease now tags).2 = none) :
    (finish g current s lease now tags).1.entry = s.entry := by
  by_cases owns : s.lease = some lease
  · by_cases ok : permitted g ∧ current.fingerprint = lease.fingerprint ∧ now < lease.expires
    · simp [finish, owns, ok] at h
    · simp [finish, owns, ok]
  · simp [finish, owns]

inductive Action where
  | automatic
  | x
  | native
  | copyText
  | copyUrl
  deriving DecidableEq

def outgoing (action : Action) (fitsX : Bool) (url text : Nat) : Option Nat :=
  match action with
  | .automatic => none
  | .x => if fitsX then some text else none
  | .native | .copyText => some text
  | .copyUrl => some url

theorem no_automatic_share (fitsX : Bool) (url text : Nat) :
    outgoing .automatic fitsX url text = none := rfl

theorem x_limit_enforced (url text : Nat) : outgoing .x false url text = none := rfl

theorem copy_only_link (fitsX : Bool) (url text : Nat) :
    outgoing .copyUrl fitsX url text = some url := rfl

def gate : Gate := ⟨true, true, true, true, true, true, true⟩
def sample : Source := ⟨21, 700, 9⟩
def initial : State := ⟨none, none, 0, 0, 10⟩
def session : Session := ⟨true, true⟩

theorem success_reachable :
    let (started, input) := start gate sample initial session 5 5 5 2
    let (completed, output) := finish gate sample started ⟨2, 9, 65⟩ 7 80
    input = some 21 ∧ output = some 80 ∧ completed.entry = some ⟨9, 80, 2⟩ ∧
    checked gate sample ⟨9, 80, 2⟩ 2 = some 80 ∧ outgoing .native true 10 90 = some 90 := by decide

theorem refusal_wrong_origin_or_public_id :
    start { gate with sameOrigin := false } sample initial session 5 5 5 2 = (initial, none) ∧
    cached { gate with publicIdMatches := false } sample ⟨9, 80, 2⟩ = none := by decide

theorem refusal_no_current_registered_session :
    start gate sample initial { session with current := false } 5 5 5 2 = (initial, none) ∧
    start gate sample initial { session with registered := false } 5 5 5 2 = (initial, none) := by decide

theorem refusal_without_budget :
    start gate sample { initial with calls := 5 } session 5 5 5 2 = ({ initial with calls := 5 }, none) ∧
    start gate sample { initial with running := 5 } session 5 5 5 2 = ({ initial with running := 5 }, none) := by decide

theorem refusal_hidden_target :
    cached { gate with targetPublic := false } sample ⟨9, 80, 2⟩ = none ∧
    cached { gate with phasePublic := false } sample ⟨9, 80, 2⟩ = none := by decide

theorem refusal_late_or_private_completion :
    let started := (start gate sample initial session 5 5 5 2).1
    (finish { gate with projectPublic := false } sample started ⟨2, 9, 65⟩ 7 80).2 = none ∧
    (finish gate sample started ⟨3, 9, 65⟩ 7 80).2 = none ∧
    (finish gate sample started ⟨2, 9, 65⟩ 65 80).2 = none := by decide

theorem refusal_reachable :
    let started := (start gate sample initial session 5 5 5 2).1
    start { gate with projectPublic := false } sample initial session 5 5 5 2 = (initial, none) ∧
    (start { gate with sourceMatches := false } sample initial session 5 5 5 2).2 = none ∧
    (start gate sample started session 5 5 6 3).2 = none ∧
    (finish gate { sample with fingerprint := 10 } started ⟨2, 9, 65⟩ 7 80).2 = none ∧
    cached { gate with targetInProject := false } sample ⟨9, 80, 2⟩ = none ∧
    checked gate sample ⟨9, 80, 2⟩ 3 = none := by decide

end Verification.ResonanceTags
