import Std

namespace Verification.DocumentCsp

-- Normalized origins, with default ports resolved by the browser.
structure Origin where
  scheme : String
  host : String
  port : Nat
  deriving DecidableEq

def allows (page src : Origin) : Prop :=
  src = page ∨ (src.scheme = "https" ∧ src.host = "static.cloudflareinsights.com" ∧ src.port = 443)

def analytics : Origin := ⟨"https", "static.cloudflareinsights.com", 443⟩

theorem same_origin (page : Origin) : allows page page := Or.inl rfl

theorem analytics_allowed (page : Origin) : allows page analytics := by
  right
  exact ⟨rfl, rfl, rfl⟩

theorem external_only_analytics (page src : Origin) (external : src ≠ page)
    (allowed : allows page src) : src = analytics := by
  obtain ⟨scheme, host, port⟩ := allowed.resolve_left external
  cases src
  simp_all [analytics]

theorem other_origin_denied (page src : Origin) (external : src ≠ page)
    (other : src ≠ analytics) : ¬ allows page src :=
  fun allowed => other (external_only_analytics page src external allowed)

theorem reachable :
    allows ⟨"https", "app.example", 443⟩ analytics ∧
    ¬ allows ⟨"https", "app.example", 443⟩ ⟨"https", "other.example", 443⟩ := by
  exact ⟨analytics_allowed _, other_origin_denied _ _ (by decide) (by decide)⟩

end Verification.DocumentCsp
