import Std

namespace Verification.Connection

inductive Scope where
  | projectsRead | stocksRead | stocksWrite | questionsRead | questionsWrite
  | pufusWrite | memoryRead | offline
  deriving DecidableEq, Repr

structure Grant where
  id : Nat
  owner : Nat
  scopes : List Scope
  projects : Option (List Nat)
  deriving DecidableEq, Repr

-- State for one user after all intended KV deletions have succeeded.
-- resource denotes the effective audience after legacy-resource resolution.
structure ProviderGrant where
  grant : Grant
  client : Nat
  resource : Nat
  deriving DecidableEq, Repr

def authorize (cimd : Bool) (fresh : ProviderGrant) (previous : List ProviderGrant) :
    List ProviderGrant :=
  fresh :: previous.filter (fun old =>
    cimd || old.client != fresh.client || old.resource != fresh.resource)

def revokeProviderGrant (id : Nat) (previous : List ProviderGrant) : List ProviderGrant :=
  previous.filter (fun old => old.grant.id != id)

theorem cimd_preserves_prior_grants (fresh : ProviderGrant) (previous : List ProviderGrant) :
    authorize true fresh previous = fresh :: previous := by
  simp [authorize]

theorem registered_replaces_matching_grants (fresh old : ProviderGrant)
    (previous : List ProviderGrant) (distinct : old ≠ fresh) :
    old ∈ authorize false fresh previous ↔
      old ∈ previous ∧ (old.client ≠ fresh.client ∨ old.resource ≠ fresh.resource) := by
  simp [authorize, distinct]

theorem individual_revocation (id : Nat) (old : ProviderGrant) (previous : List ProviderGrant) :
    old ∈ revokeProviderGrant id previous ↔ old ∈ previous ∧ old.grant.id ≠ id := by
  simp [revokeProviderGrant]

structure Settings where
  grant : Nat
  owner : Nat
  scopes : List Scope
  projects : Option (List Nat)
  revoked : Bool
  deriving DecidableEq, Repr

structure Project where
  id : Nat
  owner : Nat
  archived : Bool
  deriving DecidableEq, Repr

def lookup (rows : List Settings) (g : Grant) : Option Settings :=
  rows.find? (fun s => s.owner == g.owner && s.grant == g.id)

def currentScopes (g : Grant) (setting : Option Settings) : List Scope :=
  match setting with
  | none => g.scopes
  | some s => g.scopes.filter (fun scope => s.scopes.contains scope)

def currentProjects (g : Grant) (setting : Option Settings) : Option (List Nat) :=
  match setting with | none => g.projects | some s => s.projects

def revoked (setting : Option Settings) : Bool :=
  match setting with | none => false | some s => s.revoked

structure Request where
  providerVerified : Bool
  ownerExists : Bool
  onboarded : Bool
  propsOwner : Nat
  deriving DecidableEq, Repr

structure Access where
  scopes : List Scope
  projects : List Nat
  deriving DecidableEq, Repr

def eligible (owner : Nat) (selection : Option (List Nat)) (p : Project) : Bool :=
  p.owner == owner && !p.archived && selection.all (fun ids => ids.contains p.id)

def available (owner : Nat) (selection : Option (List Nat)) (projects : List Project) : List Nat :=
  (projects.filter (eligible owner selection)).map Project.id

theorem available_only_active_owned (owner id : Nat) (selection : Option (List Nat))
    (projects : List Project) (h : id ∈ available owner selection projects) :
    ∃ p ∈ projects, p.id = id ∧ p.owner = owner ∧ p.archived = false ∧
      (selection = none ∨ ∃ ids, selection = some ids ∧ id ∈ ids) := by
  obtain ⟨p, hp, rfl⟩ := List.mem_map.mp h
  obtain ⟨member, ok⟩ := List.mem_filter.mp hp
  cases selection with
  | none =>
    simp [eligible] at ok
    exact ⟨p, member, rfl, ok.1, ok.2, Or.inl rfl⟩
  | some ids =>
    simp [eligible] at ok
    exact ⟨p, member, rfl, ok.1.1, ok.1.2, Or.inr ⟨ids, rfl, ok.2⟩⟩

def resolve (r : Request) (g : Grant) (rows : List Settings) (projects : List Project) :
    Option Access :=
  let setting := lookup rows g
  if !(r.providerVerified && r.ownerExists && r.onboarded && r.propsOwner == g.owner) then none
  else if revoked setting then none
  else
    let scopes := currentScopes g setting
    let selection := currentProjects g setting
    let ids := available g.owner selection projects
    if selection.isSome && ids.isEmpty then none else some ⟨scopes, ids⟩

structure Manager where
  session : Bool
  authenticated : Bool
  sameOrigin : Bool
  onboarded : Bool
  user : Nat
  deriving DecidableEq, Repr

def mayManage (m : Manager) (owner : Nat) : Bool :=
  m.session && m.authenticated && m.sameOrigin && m.onboarded && m.user == owner

def managerAllowed (m : Manager) (g : Grant) : Bool := mayManage m g.owner

def setArchive (m : Manager) (p : Project) (value : Bool) : Project :=
  if mayManage m p.owner then { p with archived := value } else p

theorem archive_denied (m : Manager) (p : Project) (value : Bool)
    (h : m.session = false ∨ m.authenticated = false ∨ m.sameOrigin = false ∨
      m.onboarded = false ∨ m.user ≠ p.owner) : setArchive m p value = p := by
  rcases h with h | h | h | h | h <;> simp [setArchive, mayManage, h]

theorem archive_restore (m : Manager) (p : Project) (owner : Nat)
    (selection : Option (List Nat)) (h : mayManage m p.owner = true)
    (active : p.archived = false) :
    eligible owner selection (setArchive m p true) = false ∧
    setArchive m (setArchive m p true) false = p := by
  cases p
  simp_all [setArchive, eligible]

def projectsOwned (owner : Nat) (selected : Option (List Nat)) (projects : List Project) : Bool :=
  match selected with
  | none => true
  | some ids => !ids.isEmpty && ids.all (fun id => (available owner none projects).contains id)

structure State where
  settings : List Settings
  refreshCount : Nat
  business : Nat
  deriving DecidableEq, Repr

def replace (g : Grant) (setting : Settings) (rows : List Settings) : List Settings :=
  setting :: rows.filter (fun s => !(s.owner == g.owner && s.grant == g.id))

def edit (m : Manager) (g : Grant) (scopes : List Scope) (selected : Option (List Nat))
    (projects : List Project) (s : State) (keep : Bool := false) : State :=
  if managerAllowed m g && !revoked (lookup s.settings g) &&
      scopes.all (fun scope => g.scopes.contains scope) && (keep || projectsOwned g.owner selected projects) then
    let ids := if keep then currentProjects g (lookup s.settings g) else selected
    { s with settings := replace g ⟨g.id, g.owner, scopes, ids, false⟩ s.settings }
  else s

theorem edit_preserves_selection (m : Manager) (g : Grant) (scopes : List Scope)
    (projects : List Project) (s : State) :
    currentProjects g (lookup (edit m g scopes none projects s true).settings g) =
      currentProjects g (lookup s.settings g) := by
  unfold edit
  split <;> simp [lookup, replace, currentProjects]

def revoke (m : Manager) (g : Grant) (s : State) : State :=
  if managerAllowed m g then
    { s with settings := replace g ⟨g.id, g.owner, [], none, true⟩ s.settings }
  else s

-- A note key is generated by the server or derived from the grant, unique within an owner.
-- The empty string is modeled by none. Note-only edits cannot modify State.
abbrev Notes := Nat → Nat → Option Nat

def editNote (m : Manager) (g : Grant) (rows : List Settings) (key : Nat)
    (value : Option Nat) (before : Notes) : Notes :=
  if managerAllowed m g && !revoked (lookup rows g) then
    fun owner id => if owner = g.owner ∧ id = key then value else before owner id
  else before

theorem note_saved (m : Manager) (g : Grant) (rows : List Settings) (key : Nat)
    (value : Option Nat) (before : Notes)
    (ok : managerAllowed m g = true) (active : revoked (lookup rows g) = false) :
    editNote m g rows key value before g.owner key = value := by
  simp [editNote, ok, active]

theorem note_isolated (m : Manager) (g : Grant) (rows : List Settings) (key : Nat)
    (value : Option Nat) (before : Notes) (owner id : Nat)
    (other : owner ≠ g.owner ∨ id ≠ key) :
    editNote m g rows key value before owner id = before owner id := by
  rcases other with h | h <;> unfold editNote <;> split <;> simp [h]

theorem note_denied (m : Manager) (g : Grant) (rows : List Settings) (key : Nat)
    (value : Option Nat) (before : Notes)
    (denied : managerAllowed m g = false ∨ revoked (lookup rows g) = true) :
    editNote m g rows key value before = before := by
  rcases denied with h | h <;> simp [editNote, h]

theorem note_blocked_after_revoke (m : Manager) (g : Grant) (s : State) (key : Nat)
    (value : Option Nat) (before : Notes) (ok : managerAllowed m g = true) :
    editNote m g (revoke m g s).settings key value before = before := by
  apply note_denied
  right
  simp [revoke, ok, lookup, replace, revoked]

def idleSeconds : Nat := 30 * 86400

-- Lower-level callback guard: the provider has already validated a credential.
def refreshAllowed (g : Grant) (rows : List Settings) : Bool :=
  let setting := lookup rows g
  let allowed := match setting with | none => g.scopes | some s => s.scopes
  !revoked setting && allowed.contains .offline && g.scopes.contains .offline

def refreshTTL (g : Grant) (rows : List Settings) : Nat :=
  let allowed := match lookup rows g with | none => g.scopes | some s => s.scopes
  if g.scopes.contains .offline && allowed.contains .offline then idleSeconds else 0

def refreshCallback (g : Grant) (s : State) : State :=
  if refreshAllowed g s.settings then { s with refreshCount := s.refreshCount + 1 }
  else s

-- Issuance retains the provider's original grant, independently of later DB settings.
structure RefreshCredential where
  grant : Grant
  deriving DecidableEq, Repr

def mintRefresh (g : Grant) (issuanceRows : List Settings) : Option RefreshCredential :=
  if !revoked (lookup issuanceRows g) && refreshTTL g issuanceRows != 0 then some ⟨g⟩
  else none

-- Token generation, client and unwrap checks are external. timedRefresh checks expiry.
-- A true Bool cannot manufacture a credential absent from authorization-code issuance.
def validateRefresh (providerValid : Bool) (credential : Option RefreshCredential) : Option Grant :=
  if providerValid then credential.map RefreshCredential.grant else none

-- Public entry: issuance settings and callback-time settings can differ arbitrarily.
def refresh (providerValid : Bool) (g : Grant) (issuanceRows : List Settings) (s : State) : State :=
  match validateRefresh providerValid (mintRefresh g issuanceRows) with
  | none => s
  | some originalGrant => refreshCallback originalGrant s

-- The provider checks KV's 60-second minimum both before and after the callback.
def timedRefresh (valid : Bool) (g : Grant) (rows : List Settings) (s : State)
    (expires start finish : Nat) : State × Nat :=
  if start + 60 ≤ expires ∧ finish + 60 ≤ expires then
    let next := refresh valid g rows s
    if next.refreshCount = s.refreshCount then (s, expires)
    else (next, finish + idleSeconds)
  else (s, expires)

theorem too_late_preserves_grant (valid : Bool) (g : Grant) (rows : List Settings) (s : State)
    (expires start finish : Nat) (late : expires < start + 60 ∨ expires < finish + 60) :
    timedRefresh valid g rows s expires start finish = (s, expires) := by
  unfold timedRefresh
  split
  · omega
  · rfl

theorem denied_preserves_grant (valid : Bool) (g : Grant) (rows : List Settings) (s : State)
    (expires start finish : Nat) (denied : refresh valid g rows s = s) :
    timedRefresh valid g rows s expires start finish = (s, expires) := by
  simp [timedRefresh, denied]

theorem refresh_slides (g : Grant) (rows : List Settings) (s : State) (expires start finish : Nat)
    (issued : mintRefresh g rows = some ⟨g⟩) (allowed : refreshAllowed g s.settings = true)
    (early : start + 60 ≤ expires) (ready : finish + 60 ≤ expires) :
    timedRefresh true g rows s expires start finish =
      ({ s with refreshCount := s.refreshCount + 1 }, finish + 30 * 86400) := by
  simp [timedRefresh, early, ready, refresh, validateRefresh, issued, refreshCallback, allowed, idleSeconds]

def tool (required : Scope) (access : Access) (s : State) : State :=
  if access.scopes.contains required then { s with business := s.business + 1 } else s

theorem scopes_never_exceed_original (g : Grant) (setting : Option Settings) (scope : Scope)
    (h : scope ∈ currentScopes g setting) : scope ∈ g.scopes := by
  cases setting with
  | none => exact h
  | some s => exact (List.mem_filter.mp h).1

theorem latest_scope_required (g : Grant) (s : Settings) (scope : Scope)
    (h : scope ∈ currentScopes g (some s)) : scope ∈ s.scopes := by
  simpa using (List.mem_filter.mp h).2

theorem wrong_owner_rejected (r : Request) (g : Grant) (rows : List Settings)
    (projects : List Project) (h : r.propsOwner ≠ g.owner) :
    resolve r g rows projects = none := by
  simp [resolve, h]

theorem revoked_access_rejected (r : Request) (g : Grant) (rows : List Settings)
    (projects : List Project) (h : revoked (lookup rows g) = true) :
    resolve r g rows projects = none := by
  simp [resolve, h]

theorem revoked_refresh_rejected (valid : Bool) (g : Grant) (issuanceRows : List Settings) (s : State)
    (h : revoked (lookup s.settings g) = true) : refresh valid g issuanceRows s = s := by
  cases valid <;>
    by_cases minted : (!revoked (lookup issuanceRows g) && refreshTTL g issuanceRows != 0) = true <;>
    simp [refresh, mintRefresh, validateRefresh, minted, refreshCallback, refreshAllowed, h]

theorem original_offline_missing_zero_ttl (g : Grant) (rows : List Settings)
    (h : .offline ∉ g.scopes) : refreshTTL g rows = 0 := by
  simp [refreshTTL, h]

theorem original_offline_missing_no_credential (g : Grant) (issuanceRows : List Settings)
    (h : .offline ∉ g.scopes) : mintRefresh g issuanceRows = none := by
  simp [mintRefresh, original_offline_missing_zero_ttl g issuanceRows h]

theorem minted_credential_preserves_original (g : Grant) (issuanceRows : List Settings)
    (credential : RefreshCredential) (h : mintRefresh g issuanceRows = some credential) :
    credential.grant = g := by
  unfold mintRefresh at h
  split at h
  · have original : (⟨g⟩ : RefreshCredential) = credential := Option.some.inj h
    rw [← original]
  · contradiction

theorem original_offline_missing_refresh_rejected (valid : Bool) (g : Grant)
    (issuanceRows : List Settings) (s : State) (h : .offline ∉ g.scopes) :
    refresh valid g issuanceRows s = s := by
  simp [refresh, original_offline_missing_no_credential g issuanceRows h, validateRefresh]

theorem latest_offline_missing_refresh_rejected (valid : Bool) (g : Grant)
    (issuanceRows : List Settings) (s : State) (setting : Settings)
    (found : lookup s.settings g = some setting) (h : .offline ∉ setting.scopes) :
    refresh valid g issuanceRows s = s := by
  cases valid <;>
    by_cases minted : (!revoked (lookup issuanceRows g) && refreshTTL g issuanceRows != 0) = true <;>
    simp [refresh, mintRefresh, validateRefresh, minted, refreshCallback, refreshAllowed, found, h]

theorem provider_denial_preserves_all (g : Grant) (issuanceRows : List Settings) (s : State) :
    refresh false g issuanceRows s = s := by
  simp [refresh, validateRefresh]

theorem revoked_settings_cannot_revive (m : Manager) (g : Grant) (scopes : List Scope)
    (selected : Option (List Nat)) (projects : List Project) (s : State)
    (h : revoked (lookup s.settings g) = true) : edit m g scopes selected projects s = s := by
  simp [edit, h]

theorem refresh_preserves_business (valid : Bool) (g : Grant) (issuanceRows : List Settings) (s : State) :
    (refresh valid g issuanceRows s).business = s.business := by
  unfold refresh
  split
  · rfl
  · unfold refreshCallback
    split <;> rfl

theorem refresh_preserves_settings (valid : Bool) (g : Grant) (issuanceRows : List Settings) (s : State) :
    (refresh valid g issuanceRows s).settings = s.settings := by
  unfold refresh
  split
  · rfl
  · unfold refreshCallback
    split <;> rfl

theorem management_denial_preserves_all (m : Manager) (g : Grant) (scopes : List Scope)
    (selected : Option (List Nat)) (projects : List Project) (s : State)
    (h : managerAllowed m g = false) : edit m g scopes selected projects s = s := by
  simp [edit, h]

theorem missing_scope_preserves_business (required : Scope) (access : Access) (s : State)
    (h : required ∉ access.scopes) : tool required access s = s := by
  simp [tool, h]

def grant : Grant := ⟨7, 1, [.projectsRead, .offline], some [10]⟩
def request : Request := ⟨true, true, true, 1⟩
def manager : Manager := ⟨true, true, true, true, 1⟩
def projects : List Project := [⟨10, 1, false⟩, ⟨20, 1, false⟩, ⟨30, 2, false⟩, ⟨40, 1, true⟩]
def initial : State := ⟨[], 0, 9⟩
def changed : State := edit manager grant [.projectsRead, .offline] (some [20]) projects initial

theorem note_examples :
    let notes := editNote manager grant [] 100 (some 42) (fun _ _ => none)
    notes 1 100 = some 42 ∧ notes 2 100 = none ∧ notes 1 101 = none ∧
    editNote manager grant [] 100 none notes 1 100 = none ∧
    editNote {manager with user := 2} grant [] 100 none notes 1 100 = some 42 := by decide

theorem initial_success_example :
    resolve request grant initial.settings projects = some ⟨[.projectsRead, .offline], [10]⟩ := by decide

theorem project_change_beyond_initial_grant_example :
    resolve request grant changed.settings projects = some ⟨[.projectsRead, .offline], [20]⟩ := by decide

theorem all_projects_setting_example :
    resolve request grant (edit manager grant [.projectsRead] none projects changed).settings projects =
      some ⟨[.projectsRead], [10, 20]⟩ := by decide

theorem archived_rejected_example :
    resolve request grant [⟨7, 1, [.projectsRead], some [40], false⟩] projects = none ∧
    edit manager grant [.projectsRead] (some [40]) projects initial = initial := by decide

theorem restored_example :
    let p := setArchive manager ⟨10, 1, false⟩ true
    resolve request grant [] [p] = none ∧
    resolve request grant [] [setArchive manager p false] = some ⟨grant.scopes, [10]⟩ := by decide

theorem empty_is_not_all_example :
    resolve request grant [⟨7, 1, [.projectsRead], some [], false⟩] projects = none := by decide

theorem foreign_project_rejected_example :
    resolve request grant [⟨7, 1, [.projectsRead], some [30], false⟩] projects = none := by decide

theorem foreign_settings_ignored_example :
    resolve request grant [⟨7, 2, [], none, true⟩] projects =
      some ⟨[.projectsRead, .offline], [10]⟩ := by decide

theorem ungranted_scope_removed_example :
    currentScopes grant (some ⟨7, 1, [.projectsRead, .stocksWrite], none, false⟩) =
      [.projectsRead] := by decide

theorem revoked_denial_example :
    resolve request grant (revoke manager grant changed).settings projects = none := by decide

theorem refresh_success_example : refresh true grant initial.settings changed = { changed with refreshCount := 1 } := by decide

theorem offline_removal_blocks_refresh_example :
    refresh true grant initial.settings (edit manager grant [.projectsRead] none projects changed) =
      edit manager grant [.projectsRead] none projects changed := by decide

theorem offline_removal_zero_ttl_example :
    refreshTTL grant (edit manager grant [.projectsRead] none projects changed).settings = 0 := by decide

def noOfflineGrant : Grant := ⟨7, 1, [.projectsRead], some [10]⟩
def offlineAdded : State := ⟨[⟨7, 1, [.projectsRead, .offline], some [10], false⟩], 0, 9⟩

theorem callback_rejects_added_offline_example :
    refreshCallback noOfflineGrant offlineAdded = offlineAdded := by decide

theorem renewed_beyond_initial_expiry_example :
    let first := timedRefresh true grant [] initial idleSeconds 2500000 2500000
    timedRefresh true grant [] first.1 first.2 3000000 3000000 =
      ({ initial with refreshCount := 2 }, 5592000) := by decide

theorem expired_during_callback_example :
    timedRefresh true grant [] initial idleSeconds (idleSeconds - 60) idleSeconds =
      (initial, idleSeconds) := by decide

theorem added_offline_cannot_mint_example :
    mintRefresh noOfflineGrant offlineAdded.settings = none := by decide

theorem added_offline_zero_ttl_example :
    refreshTTL noOfflineGrant offlineAdded.settings = 0 := by decide

theorem added_offline_cannot_refresh_example :
    refresh true noOfflineGrant offlineAdded.settings offlineAdded = offlineAdded := by decide

theorem added_offline_after_issuance_cannot_refresh_example :
    refresh true noOfflineGrant initial.settings offlineAdded = offlineAdded := by decide

end Verification.Connection
