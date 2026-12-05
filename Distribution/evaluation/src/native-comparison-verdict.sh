#!/usr/bin/env bash
# Judge of a matched pair of comparison-case journeys
# (Distribution/evaluation/src/native-comparison-pair.sh), outside both arms. It reads the
# pair's observations only: whether each arm's payload is a frozen commit,
# whether both started from the same case and project basis under the same
# host, settings and events, whether each arm completed and what its case
# assessor concluded. Outcome comes first: the candidate preserves the
# outcome only when both arms passed their case assessment; an arm that
# missed a decision or decisive proof never becomes equivalent through lower
# effort, and a pair with unmatched or unknown conditions is not comparable.
# Effort is reported after the verdict and never changes it. When the pair
# is incomplete or not comparable, no effort difference is computed: each
# arm's partial effort stays its own observation, the unknowns are named and
# recovery says what a maintainer can do, never resubmitting a stopped turn.
#
#   native_comparison_judge OBSERVATIONS
#     Leaves native_comparison_verdict_status (pass when the candidate kept or
#     improved the outcome with its proof, else fail), _outcome
#     (preserved, improved, regressed, neither-passed, incomplete or
#     not-comparable) and _reason.
#   native_comparison_verdict_effort OBSERVATIONS
#     Prints the effort lines that follow a verdict.
#   native_comparison_verdict_unknowns OBSERVATIONS
#     Prints an `unknown:` line per arm fact the pair did not observe.
#   native_comparison_verdict_recovery OBSERVATIONS
#     Prints `recovery:` lines for an incomplete or not comparable pair.
# shellcheck disable=SC2034,SC2312 # Verdict globals are read by the caller; fields print as observed.

native_comparison_verdict_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
native_comparison_verdict_status=
native_comparison_verdict_outcome=
native_comparison_verdict_reason=

native_comparison_judge() {
  local result
  result=$(node "${native_comparison_verdict_dir}/native-comparison-verdict.mjs" "$1") || return
  native_comparison_verdict_status=${result%%$'\n'*}
  result=${result#*$'\n'}
  native_comparison_verdict_outcome=${result%%$'\n'*}
  native_comparison_verdict_reason=${result#*$'\n'}
}

native_comparison_verdict_effort() {
  node "${native_comparison_verdict_dir}/native-comparison-verdict.mjs" "$1" effort "${native_comparison_verdict_outcome}"
}

native_comparison_verdict_unknowns() {
  node "${native_comparison_verdict_dir}/native-comparison-verdict.mjs" "$1" unknowns
}

native_comparison_verdict_recovery() {
  node "${native_comparison_verdict_dir}/native-comparison-verdict.mjs" "$1" recovery "${native_comparison_verdict_outcome}"
}

native_comparison_verdict_report() {
  node "${native_comparison_verdict_dir}/native-comparison-verdict.mjs" "$1" report "${native_comparison_verdict_outcome}"
}
