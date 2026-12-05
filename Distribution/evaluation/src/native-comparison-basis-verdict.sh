#!/usr/bin/env bash
# Judge of a comparison record's recovery (native-comparison-basis.sh). It
# reads the recovery observation only. The earlier basis is recovered when
# the record names its inputs, a commit of the repository holds exactly
# those bytes, and the record is as it was added (or not yet tracked): a
# record whose inputs no commit holds, or one edited after it was added,
# cannot stand for an earlier observation. What a rerun would meet now
# never changes that verdict; it is stated beside it.
#
#   native_comparison_recovery_judge OBSERVATIONS
#     Leaves native_comparison_recovery_status (pass or fail) and _reason.
#   native_comparison_recovery_rerun OBSERVATIONS
#     Prints a `rerun-limit:` line per drift that keeps a rerun from
#     repeating the recorded conditions, then `rerun:` (unavailable, not as
#     recorded, or possible), from the recovered case basis, with what
#     recovery never rechecks.
# shellcheck disable=SC2034,SC2312 # Verdict globals are read by the caller; fields print as observed.

native_comparison_recovery_status=
native_comparison_recovery_reason=
native_comparison_basis_verdict_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)

native_comparison_recovery_judge() {
  local judged
  judged=$(node "${native_comparison_basis_verdict_dir}/native-comparison-basis-verdict.mjs" judge "$1") || return
  native_comparison_recovery_status=${judged%%$'\n'*}
  native_comparison_recovery_reason=${judged#*$'\n'}
}

native_comparison_recovery_rerun() {
  node "${native_comparison_basis_verdict_dir}/native-comparison-basis-verdict.mjs" rerun "$1"
}
