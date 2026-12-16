import Verification.Auth
import Verification.Jobs
import Verification.McpVisibility

namespace Verification.McpSafety

-- 既存データの扱いと、新しいURLの判定待ちを区別する。
inductive Status where
  | legacy | pending | safe | review | blocked
  deriving DecidableEq

structure Item where
  present : Bool
  version : Nat
  status : Status
  approved : Option Nat
  deriving DecidableEq

def reviewable (status : Status) : Bool :=
  decide (status = .review ∨ status = .blocked)

def released (item : Item) : Bool :=
  item.present && (item.status == .legacy || item.status == .safe ||
    (reviewable item.status && decide (item.approved = some item.version)))

theorem pending_never_released (item : Item) (waiting : item.status = .pending) :
    released item = false := by
  simp [released, reviewable, waiting]

theorem restricted_requires_current_approval (item : Item)
    (restricted : item.status = .review ∨ item.status = .blocked) :
    released item = true ↔ item.present = true ∧ item.approved = some item.version := by
  rcases restricted with h | h <;> simp [released, reviewable, h]

-- 各保存先に固有の対象。共有記事を参照していても別のストックの許可は独立する。
structure State where
  owner : Nat
  target : Item
  other : Item
  sources : List Item
  business : McpVisibility.WriteState
  deriving DecidableEq

-- /stocks/:id/mcp-safety と /questions/:id/mcp-safety は委任先の許可表にない。
def inspect (r : Auth.Request) (user : Nat) (s : State) : Option Item :=
  if Auth.apiAllowed { r with method := .get, route := .other } &&
      s.target.present && (s.owner == user) then some s.target else none

theorem delegated_inspection_denied (r : Auth.Request) (user : Nat) (s : State)
    (delegated : r.kind = .token ∨ r.kind = .mcp) : inspect r user s = none := by
  rcases delegated with h | h <;>
    simp [inspect, Auth.apiAllowed, Auth.routeAllowed, Auth.tokenRoute, Auth.mcpRoute, h]

theorem foreign_inspection_denied (r : Auth.Request) (user : Nat) (s : State)
    (foreign : s.owner ≠ user) : inspect r user s = none := by
  simp [inspect, foreign]

def mayChange (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State) : Bool :=
  Auth.apiAllowed { r with method := .post, route := .other } &&
    (allow != s.target.approved.isSome) && s.sources.all released && s.target.present &&
    (s.owner == user) && (s.target.version == version) &&
    reviewable s.target.status

def change (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State) : Bool × State :=
  if mayChange r user version allow s then
    let nextVersion := s.target.version + 1
    let approval := if allow then some nextVersion else none
    (true, { s with target := { s.target with version := nextVersion, approved := approval } })
  else (false, s)

theorem delegated_denied (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State)
    (delegated : r.kind = .token ∨ r.kind = .mcp) :
    change r user version allow s = (false, s) := by
  rcases delegated with h | h <;>
    simp [change, mayChange, Auth.apiAllowed, Auth.routeAllowed, Auth.tokenRoute, Auth.mcpRoute, h]

theorem cross_origin_denied (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State)
    (web : r.kind = .session) (otherSite : r.sameOrigin = false) :
    change r user version allow s = (false, s) := by
  simp [change, mayChange, Auth.apiAllowed, Auth.csrfAllowed, Auth.safeMethod, web, otherSite]

theorem foreign_denied (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State)
    (foreign : s.owner ≠ user) : change r user version allow s = (false, s) := by
  simp [change, mayChange, foreign]

theorem deleted_denied (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State)
    (deleted : s.target.present = false) : change r user version allow s = (false, s) := by
  simp [change, mayChange, deleted]

theorem stale_denied (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State)
    (stale : s.target.version ≠ version) : change r user version allow s = (false, s) := by
  simp [change, mayChange, stale]

theorem pending_denied (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State)
    (waiting : s.target.status = .pending) : change r user version allow s = (false, s) := by
  simp [change, mayChange, reviewable, waiting]

theorem source_change_denied (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State)
    (denied : s.sources.all released = false) : change r user version allow s = (false, s) := by
  simp [change, mayChange, denied]

theorem same_action_denied (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State)
    (same : allow = s.target.approved.isSome) :
    change r user version allow s = (false, s) := by
  simp [change, mayChange, same]

theorem approval_or_revocation (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State)
    (allowed : mayChange r user version allow s = true) :
    (change r user version allow s).1 = true ∧
      released (change r user version allow s).2.target = allow := by
  have guards := allowed
  simp only [mayChange, Bool.and_eq_true, reviewable, decide_eq_true_eq] at guards
  have present := guards.1.1.1.2
  rcases guards.2 with risk | risk <;> cases allow <;>
    simp [change, allowed, released, present, risk, reviewable]

theorem repeated_version_denied (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State)
    (allowed : mayChange r user version allow s = true) :
    let after := (change r user version allow s).2
    change r user s.target.version allow after = (false, after) := by
  apply stale_denied
  simp [change, allowed]

theorem other_copy_unchanged (r : Auth.Request) (user version : Nat) (allow : Bool) (s : State) :
    (change r user version allow s).2.other = s.other := by
  cases decision : mayChange r user version allow s <;> simp [change, decision]

-- 編集で判定対象が変わった時点。再取得を待つURLの status は pending。
def replaceContent (item : Item) (version : Nat) (status : Status) : Item :=
  { item with version := version, status := status, approved := none }

theorem edit_requires_fresh_approval (item : Item) (version : Nat) (status : Status)
    (risk : status = .review ∨ status = .blocked) :
    (replaceContent item version status).approved = none ∧
      released (replaceContent item version status) = false := by
  rcases risk with h | h <;> simp [replaceContent, released, h]

-- 通常の問いの本文編集。再判定結果を status とし、版の更新と許可解除を同時に扱う。
structure Question where
  state : State
  text : Nat
  ready : Bool
  edited : Bool
  deriving DecidableEq

def editQuestion (r : Auth.Request) (user expected value : Nat) (status : Status)
    (q : Question) : Question :=
  let s := q.state
  if Auth.apiAllowed { r with method := .patch, route := .questionRead } &&
      s.target.present && (user == s.owner) && q.ready && (expected == s.target.version) &&
      (q.text != value || s.target.status != status) then
    { q with text := value, edited := q.edited || q.text != value
             state := { s with target := replaceContent s.target (s.target.version + 1) status } }
  else q

theorem invalid_question_edit_unchanged (r : Auth.Request) (user expected value : Nat)
    (status : Status) (q : Question)
    (invalid : Auth.apiAllowed { r with method := .patch, route := .questionRead } = false ∨
      q.state.target.present = false ∨ user ≠ q.state.owner ∨ q.ready = false ∨
      expected ≠ q.state.target.version) :
    editQuestion r user expected value status q = q := by
  rcases invalid with h | h | h | h | h <;> simp [editQuestion, h]

theorem changed_question_resets_approval (r : Auth.Request) (value : Nat) (status : Status)
    (q : Question) (access : Auth.apiAllowed { r with method := .patch, route := .questionRead } = true)
    (present : q.state.target.present = true) (ready : q.ready = true) (changed : q.text ≠ value) :
    editQuestion r q.state.owner q.state.target.version value status q =
      { q with text := value, edited := true
               state := { q.state with target := { q.state.target with
                 version := q.state.target.version + 1, approved := none, status := status } } } := by
  simp [editQuestion, replaceContent, access, present, ready, changed]

-- 旧AIの問いの再生成条件のうち、本文編集で変わる部分。
def queueAfterStockNote (eligible : Bool) (q : Question) : Bool := eligible && !q.edited

theorem edited_question_preserved (eligible : Bool) (q : Question) (edited : q.edited = true) :
    queueAfterStockNote eligible q = false := by
  simp [queueAfterStockNote, edited]

-- URL記事の取得・要約失敗は判定を確定しない。現在の版だけが結果を反映できる。
def complete (item : Item) (generation job : Nat) (result : Option Status) : Item :=
  match result with
  | none => item
  | some status =>
      if item.present && (generation == job) then replaceContent item (item.version + 1) status
      else item

theorem stale_completion_unchanged (item : Item) (generation job : Nat) (status : Status)
    (stale : generation ≠ job) : complete item generation job (some status) = item := by
  simp [complete, stale]

theorem failed_fetch_denied (item : Item) (generation job : Nat) (waiting : item.status = .pending) :
    released (complete item generation job none) = false := pending_never_released item waiting

-- AIの問いは生成元、メモリは同じプロジェクトで追跡できる現存の出典を渡す。
def readable (p : McpVisibility.Principal) (required : McpVisibility.Scope)
    (row : McpVisibility.Row) (item : Item) (sources : List Item) : Bool :=
  McpVisibility.access p required row && released item && sources.all released

theorem readable_conditions (p : McpVisibility.Principal) (required : McpVisibility.Scope)
    (row : McpVisibility.Row) (item : Item) (sources : List Item) :
    readable p required row item sources = true ↔
      required ∈ p.scopes ∧ row.owner = p.user ∧ McpVisibility.projectAllowed p row.project = true ∧
      released item = true ∧ ∀ source ∈ sources, released source = true := by
  simp only [readable, Bool.and_eq_true, McpVisibility.access_conditions, List.all_eq_true, and_assoc]

theorem restricted_source_denied (p : McpVisibility.Principal) (required : McpVisibility.Scope)
    (row : McpVisibility.Row) (item source : Item) (sources : List Item)
    (included : source ∈ sources) (denied : released source = false) :
    readable p required row item sources = false := by
  cases result : readable p required row item sources with
  | false => rfl
  | true =>
      have facts := (readable_conditions p required row item sources).mp result
      have approved := facts.2.2.2.2 source included
      rw [denied] at approved
      contradiction

-- 生成元の読込後に許可が変わった場合、生成済みの本文を採用しない。
def saveQuestion (source : Item) (version old generated : Nat) : Nat :=
  if released source && (source.version == version) then generated else old

theorem changed_source_preserves_question (source : Item) (version old generated : Nat)
    (changed : released source = false ∨ source.version ≠ version) :
    saveQuestion source version old generated = old := by
  rcases changed with h | h <;> simp [saveQuestion, h]

-- B05 の書込応答から本文を返すかどうか。登録IDは本文に含めない。
def questionBody (item : Item) (same safe : Bool) (saved : McpVisibility.WriteResult) : Option Nat :=
  if released item && (same || safe) then saved.response else none

theorem hidden_question_omits_body (item : Item) (same safe : Bool) (saved : McpVisibility.WriteResult)
    (hidden : released item = false) : questionBody item same safe saved = none := by
  simp [questionBody, hidden]

theorem old_restricted_body_omitted (item : Item) (saved : McpVisibility.WriteResult) :
    questionBody item false false saved = none := by
  simp [questionBody]

-- B07で使う関連の成立条件。問いに紐付くリンクの発行と再照会時に評価する。
def linkRelation (related : Bool) (question : Item) (sources : List Item) : Bool :=
  related && released question && sources.all released

theorem hidden_question_disables_link (related : Bool) (question : Item) (sources : List Item)
    (hidden : released question = false) : linkRelation related question sources = false := by
  simp [linkRelation, hidden]

-- ページ・総数を求める前の候補、または自動生成の入力候補。
def candidates (items : List Item) : List Item := items.filter released

theorem candidates_only_released (item : Item) (items : List Item)
    (included : item ∈ candidates items) : released item = true :=
  (List.mem_filter.mp included).2

theorem denied_item_ignored (item : Item) (items : List Item) (denied : released item = false) :
    candidates (item :: items) = candidates items := by
  simp [candidates, denied]

-- 生成直前にB08と同じ所有者・世代を照合し、古い入力の再利用を防ぐ。
def memoryCall (owner : Jobs.Owner) (revision : Nat) (items : List Item) : Option (List Item) :=
  if Jobs.mayCommitMemory owner revision then some (candidates items) else none

theorem stale_memory_not_sent (owner : Jobs.Owner) (revision : Nat) (items : List Item)
    (stale : owner.revision ≠ revision) : memoryCall owner revision items = none := by
  simp [memoryCall, Jobs.mayCommitMemory, stale]

-- 許可を使って生成したメモリの出典ごとに、同一の保存先と許可版を確認する。
def trackedApproval (memory source : McpVisibility.Row) (item : Item) (version : Nat) : Bool :=
  (source.owner == memory.owner) && (source.project == memory.project) &&
    released item && item.approved.isSome && (item.version == version)

theorem old_approval_denied (memory source : McpVisibility.Row) (item : Item) (version : Nat)
    (stale : item.version ≠ version) : trackedApproval memory source item version = false := by
  simp [trackedApproval, stale]

theorem revoked_approval_denied (memory source : McpVisibility.Row) (item : Item) (version : Nat)
    (revoked : item.approved = none) : trackedApproval memory source item version = false := by
  simp [trackedApproval, revoked]

def web : Auth.Request := ⟨.session, true, true, true, true, .post, .other⟩
def before : State := ⟨1, ⟨true, 7, .blocked, none⟩, ⟨true, 7, .blocked, none⟩, [],
  ⟨[], [], [7], [3], [5], 1⟩⟩

theorem question_edit_reachable :
    let q : Question := ⟨(change web 1 7 true before).2, 10, true, false⟩
    let saved := editQuestion web 1 8 11 .review q
    saved.text = 11 ∧ released saved.state.target = false ∧
    queueAfterStockNote true q = true ∧ queueAfterStockNote true saved = false ∧
    editQuestion web 1 7 11 .review q = q ∧
    editQuestion { web with kind := .mcp } 1 8 11 .review q = q := by decide

theorem approve_revoke_reachable :
    let after := (change web 1 7 true before).2
    inspect web 1 before = some before.target ∧ released before.target = false ∧
    released after.target = true ∧ released after.other = false ∧
    trackedApproval McpVisibility.hidden McpVisibility.hidden after.target 8 = true ∧
    trackedApproval McpVisibility.hidden McpVisibility.hidden after.target 7 = false ∧
      released (change web 1 8 false after).2.target = false := by decide

theorem rejection_reachable :
    change web 1 6 true before = (false, before) ∧
    change { web with kind := .mcp } 1 7 true before = (false, before) ∧
    change { web with live := false } 1 7 true before = (false, before) := by decide

theorem read_and_generation_reachable :
    let old : Item := ⟨true, 2, .legacy, none⟩
    let waiting : Item := ⟨true, 3, .pending, none⟩
    let ready := complete waiting 1 1 (some .safe)
    candidates [old, before.target, waiting, ready] = [old, ready] ∧
    saveQuestion ready 4 0 25 = 25 ∧ saveQuestion before.target 7 0 25 = 0 ∧
    linkRelation true ready [old] = true ∧ linkRelation true ready [before.target] = false ∧
    memoryCall ⟨true, true, 2⟩ 2 [before.target, ready] = some [ready] ∧
    memoryCall ⟨true, true, 3⟩ 2 [ready] = none ∧
    readable McpVisibility.reader .questionsRead McpVisibility.hidden ready [old] = true ∧
    readable McpVisibility.reader .questionsRead McpVisibility.hidden ready [before.target] = false := by
  decide

end Verification.McpSafety
