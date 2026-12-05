#!/usr/bin/env bash
# Observer of a matched pair of comparison-case journeys
# (Distribution/evaluation/src/native-comparison-pair.sh): turns each arm's
# runner observations and retained record into the pair's fields, and the
# facts compared across arms into `same`, `differs` or `unavailable for`
# the arms that lack them. It never judges; the pair judge
# (native-comparison-verdict.sh) reads what it prints. A fact an arm did not
# yield stays unknown here, never zero: an arm that stopped names where, the
# turns it did not observe and, without a readable session record, its
# workers.
#
#   native_comparison_pair_observe_arm WORK ARM TURNS EMPTY_EVENTS
#     Prints ARM's pair fields from WORK/ARM/observations.txt and its
#     retained record, and leaves the facts compared across arms in
#     WORK/ARM.compare/.
#   native_comparison_pair_match WORK FACT
#     Prints how the arms' compared FACT matches.
# shellcheck disable=SC2034,SC2154 # The pair module's arm verdict globals, local to each arm.

native_comparison_pair_observe_arm() {
  local arm_status arm_reason arm_attempt
  native_comparison_pair_arm_verdict "$1" "$2"
  node "${native_comparison_pair_dir}/native-comparison-pair-observe.mjs" observe "$@" "${arm_attempt}"
}

native_comparison_pair_match() {
  node "${native_comparison_pair_dir}/native-comparison-pair-observe.mjs" match "$@"
}
