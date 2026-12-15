import Std

namespace Verification.TrialApi

-- HomeEntry resolves the session before choosing a provider. Each page starts unlocked.
def enter (locked requested anonymous : Bool) : Bool :=
  locked || (requested && anonymous)

structure Effects where
  feedbackStarts : Nat
  fetchCalls : Nat
  deriving DecidableEq

def dispatch (locked : Bool) (s : Effects) : Effects :=
  if locked then s else ⟨s.feedbackStarts + 1, s.fetchCalls + 1⟩

theorem trial_rejected (s : Effects) : dispatch (enter false true true) s = s := by
  rfl

theorem stays_locked (requested anonymous : Bool) (s : Effects) :
    dispatch (enter true requested anonymous) s = s := by
  rfl

theorem signed_in (requested : Bool) (s : Effects) :
    dispatch (enter false requested false) s = ⟨s.feedbackStarts + 1, s.fetchCalls + 1⟩ := by
  cases requested <;> rfl

theorem ordinary_page (anonymous : Bool) (s : Effects) :
    dispatch (enter false false anonymous) s = ⟨s.feedbackStarts + 1, s.fetchCalls + 1⟩ := by
  rfl

theorem reachable :
    dispatch (enter false true true) ⟨0, 0⟩ = ⟨0, 0⟩ ∧
    dispatch (enter false true false) ⟨0, 0⟩ = ⟨1, 1⟩ := by
  exact ⟨rfl, rfl⟩

end Verification.TrialApi
