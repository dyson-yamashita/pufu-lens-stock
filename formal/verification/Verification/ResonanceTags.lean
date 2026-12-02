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
  owner : Bool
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

inductive Mode where
  | auto
  | regenerate
  deriving DecidableEq

structure Budget where
  publicDaily : Nat
  projectDaily : Nat
  publicConcurrent : Nat
  ownerDaily : Nat
  ownerConcurrent : Nat

structure State where
  entry : Option CacheEntry
  lease : Option Lease
  publicCalls : Nat
  projectCalls : Nat
  publicRunning : Nat
  ownerCalls : Nat
  ownerRunning : Nat
  business : Nat
  deriving DecidableEq

def slotFree (state : State) (now : Nat) : Bool :=
  match state.lease with
  | none => true
  | some lease => lease.expires <= now

def modeAllowed (mode : Mode) (g : Gate) (source : Source) (s : State)
    (session : Session) (budget : Budget) : Prop :=
  match mode with
  | .auto =>
    s.entry.bind (cached g source) = none ∧
      s.publicCalls < budget.publicDaily ∧ s.projectCalls < budget.projectDaily ∧
      s.publicRunning < budget.publicConcurrent
  | .regenerate =>
    session.current = true ∧ session.registered = true ∧ session.owner = true ∧
      s.ownerCalls < budget.ownerDaily ∧ s.ownerRunning < budget.ownerConcurrent

instance (mode : Mode) (g : Gate) (source : Source) (s : State)
    (session : Session) (budget : Budget) : Decidable (modeAllowed mode g source s session budget) := by
  cases mode <;> unfold modeAllowed <;> infer_instance

def mayStart (mode : Mode) (g : Gate) (source : Source) (s : State)
    (session : Session) (budget : Budget) (now : Nat) : Prop :=
  permitted g ∧ slotFree s now = true ∧ g.sourceMatches = true ∧
    modeAllowed mode g source s session budget

instance (mode : Mode) (g : Gate) (source : Source) (s : State)
    (session : Session) (budget : Budget) (now : Nat) :
    Decidable (mayStart mode g source s session budget now) :=
  inferInstanceAs (Decidable (_ ∧ _ ∧ _ ∧ _))

/-- The D1 reservation charges the mode's own budget and leases the same shared cache key. -/
def start (mode : Mode) (g : Gate) (source : Source) (s : State) (session : Session)
    (budget : Budget) (now token : Nat) : State × Option Nat :=
  if mayStart mode g source s session budget now then
    let reserved := { s with lease := some ⟨token, source.fingerprint, now + 60⟩ }
    let charged := match mode with
      | .auto => { reserved with
          publicCalls := s.publicCalls + 1
          projectCalls := s.projectCalls + 1
          publicRunning := s.publicRunning + 1 }
      | .regenerate => { reserved with
          ownerCalls := s.ownerCalls + 1
          ownerRunning := s.ownerRunning + 1 }
    (charged, some source.input)
  else (s, none)

theorem start_refusal_preserves (mode : Mode) (g : Gate) (source : Source) (s : State)
    (session : Session) (budget : Budget) (now token : Nat)
    (h : ¬ mayStart mode g source s session budget now) :
    start mode g source s session budget now token = (s, none) := by simp [start, h]

theorem start_requires_public_projection (mode : Mode) (g : Gate) (source : Source) (s : State)
    (session : Session) (budget : Budget) (now token input : Nat)
    (h : (start mode g source s session budget now token).2 = some input) :
    mayStart mode g source s session budget now ∧ input = source.input := by
  by_cases ok : mayStart mode g source s session budget now
  · exact ⟨ok, by simpa [start, ok] using h.symm⟩
  · simp [start, ok] at h

theorem auto_preserves_owner_quota (g : Gate) (source : Source) (s : State) (session : Session)
    (budget : Budget) (now token : Nat) :
    let next := (start .auto g source s session budget now token).1
    next.ownerCalls = s.ownerCalls ∧ next.ownerRunning = s.ownerRunning := by
  unfold start
  split <;> exact ⟨rfl, rfl⟩

theorem start_preserves_business (mode : Mode) (g : Gate) (source : Source) (s : State)
    (session : Session) (budget : Budget) (now token : Nat) :
    (start mode g source s session budget now token).1.business = s.business := by
  unfold start
  split
  · cases mode <;> rfl
  · rfl

/-- If the completion is refused, only the caller's own lease may be released. -/
def finish (g : Gate) (current : Source) (s : State) (lease : Lease)
    (now tags : Nat) : State × Option Nat :=
  if s.lease = some lease then
    let released := { s with lease := none }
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
def initial : State := ⟨none, none, 0, 0, 0, 0, 0, 10⟩
def visitor : Session := ⟨false, false, false⟩
def owner : Session := ⟨true, true, true⟩
def budget : Budget := ⟨5, 3, 2, 5, 2⟩

theorem success_reachable :
    let (started, input) := start .auto gate sample initial visitor budget 5 2
    let (completed, output) := finish gate sample started ⟨2, 9, 65⟩ 7 80
    input = some 21 ∧ output = some 80 ∧ completed.entry = some ⟨9, 80, 2⟩ ∧
    started.publicCalls = 1 ∧ started.projectCalls = 1 ∧ started.ownerCalls = 0 ∧
    checked gate sample ⟨9, 80, 2⟩ 2 = some 80 ∧ outgoing .native true 10 90 = some 90 := by decide

theorem owner_can_replace_cache :
    let previous := { initial with entry := some ⟨9, 80, 2⟩ }
    let (started, input) := start .regenerate gate sample previous owner budget 5 3
    let (completed, output) := finish gate sample started ⟨3, 9, 65⟩ 7 81
    input = some 21 ∧ output = some 81 ∧ completed.entry = some ⟨9, 81, 3⟩ ∧
    started.ownerCalls = 1 ∧ started.publicCalls = 0 := by decide

theorem cache_hit_does_not_reserve :
    let ready := { initial with entry := some ⟨9, 80, 2⟩ }
    cached gate sample ⟨9, 80, 2⟩ = some 80 ∧
    start .auto gate sample ready visitor budget 5 3 = (ready, none) := by decide

theorem refusal_wrong_origin_or_public_id :
    start .auto { gate with sameOrigin := false } sample initial visitor budget 5 2 = (initial, none) ∧
    cached { gate with publicIdMatches := false } sample ⟨9, 80, 2⟩ = none := by decide

theorem refusal_no_current_registered_owner :
    start .regenerate gate sample initial { owner with current := false } budget 5 2 = (initial, none) ∧
    start .regenerate gate sample initial { owner with registered := false } budget 5 2 = (initial, none) ∧
    start .regenerate gate sample initial { owner with owner := false } budget 5 2 = (initial, none) := by decide

theorem refusal_without_budget :
    (start .auto gate sample { initial with publicCalls := 5 } visitor budget 5 2).2 = none ∧
    (start .auto gate sample { initial with projectCalls := 3 } visitor budget 5 2).2 = none ∧
    (start .auto gate sample { initial with publicRunning := 2 } visitor budget 5 2).2 = none ∧
    (start .regenerate gate sample { initial with ownerCalls := 5 } owner budget 5 2).2 = none ∧
    (start .regenerate gate sample { initial with ownerRunning := 2 } owner budget 5 2).2 = none := by decide

theorem refusal_hidden_target :
    cached { gate with targetPublic := false } sample ⟨9, 80, 2⟩ = none ∧
    cached { gate with phasePublic := false } sample ⟨9, 80, 2⟩ = none := by decide

theorem refusal_late_or_private_completion :
    let started := (start .auto gate sample initial visitor budget 5 2).1
    (finish { gate with projectPublic := false } sample started ⟨2, 9, 65⟩ 7 80).2 = none ∧
    (finish gate sample started ⟨3, 9, 65⟩ 7 80).2 = none ∧
    (finish gate sample started ⟨2, 9, 65⟩ 65 80).2 = none := by decide

theorem refusal_reachable :
    let started := (start .auto gate sample initial visitor budget 5 2).1
    start .auto { gate with projectPublic := false } sample initial visitor budget 5 2 = (initial, none) ∧
    (start .auto { gate with sourceMatches := false } sample initial visitor budget 5 2).2 = none ∧
    (start .auto gate sample started visitor budget 6 3).2 = none ∧
    (finish gate { sample with fingerprint := 10 } started ⟨2, 9, 65⟩ 7 80).2 = none ∧
    cached { gate with targetInProject := false } sample ⟨9, 80, 2⟩ = none ∧
    checked gate sample ⟨9, 80, 2⟩ 3 = none := by decide

end Verification.ResonanceTags
