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

# Prints ` (where ARM stopped)` from OBSERVATIONS, or nothing.
native_comparison_verdict_stop() {
  local stop
  stop=$(native_observation_value "$1" "$2-stopped")
  [[ -z ${stop} || ${stop} == none ]] || printf ' (%s)' "${stop}"
}

# Prints ARM's unobserved turns from OBSERVATIONS (`turn N` or `turns N-M`),
# or nothing.
native_comparison_verdict_unobserved() {
  local turns
  turns=$(native_observation_value "$1" "$2-unobserved-turns")
  case ${turns} in
    '' | none) ;;
    *-*) printf 'turns %s' "${turns}" ;;
    *) printf 'turn %s' "${turns}" ;;
  esac
}

# One arm's effort line from its ARM-* fields in OBSERVATIONS; an arm that
# did not complete shows only what its observed turns spent.
native_comparison_verdict_arm_effort() {
  local observations=$1 arm=$2
  awk -v arm="$2" -v unobserved="$(native_comparison_verdict_unobserved "$1" "$2")" '
    index($0, arm "-") == 1 { key = $1; sub(/:$/, "", key); sub("^" arm "-", "", key); v[key] = $2 }
    END {
      partial = v["complete"] == "yes" ? "" : "partial, " (unobserved == "" ? "" : unobserved " unobserved, ") "counts cover observed turns only: "
      printf "effort-%s: %s%s turns, %s wakes (%s empty: %s commands, %s s), %s commands, %s s with preparation %s s, %s workers, %s recoveries, %s interventions\n",
        arm, partial, v["turns"], v["wakes"], v["empty-wakes"], v["empty-wake-commands"], v["empty-wake-seconds"],
        v["commands"], v["seconds"], v["preparation-seconds"], v["workers"], v["recoveries"], v["interventions"]
    }' "${observations}"
}

native_comparison_verdict_effort() {
  local observations=$1
  native_comparison_verdict_arm_effort "${observations}" baseline
  native_comparison_verdict_arm_effort "${observations}" candidate
  case ${native_comparison_verdict_outcome} in
    incomplete | not-comparable)
      printf 'effort-difference: not computed: the pair is %s\n' "${native_comparison_verdict_outcome}"
      ;;
    *)
      awk '
        $1 ~ /^(baseline|candidate)-(commands|seconds):$/ { key = $1; sub(/:$/, "", key); v[key] = $2 }
        END {
          printf "effort-difference: candidate %+d commands, %+.1f s against the baseline\n",
            v["candidate-commands"] - v["baseline-commands"], v["candidate-seconds"] - v["baseline-seconds"]
        }' "${observations}"
      ;;
  esac
  local standing="not a gain: the outcome is ${native_comparison_verdict_outcome}"
  case ${native_comparison_verdict_outcome} in
    preserved | improved)
      standing='compared after an outcome the candidate kept; one pair supports this observation only, not a general saving'
      ;;
    *) ;;
  esac
  printf 'effort-standing: %s\n' "${standing}"
  local baseline_usage candidate_usage
  baseline_usage=$(native_observation_value "${observations}" baseline-native-usage)
  candidate_usage=$(native_observation_value "${observations}" candidate-native-usage)
  if [[ ${baseline_usage} == \{* && ${candidate_usage} == \{* ]]; then
    printf 'effort-native-usage-baseline: %s\neffort-native-usage-candidate: %s\n' "${baseline_usage}" "${candidate_usage}"
    case ${native_comparison_verdict_outcome} in
      incomplete | not-comparable) echo 'effort-native-usage-difference: not computed' ;;
      *) jq -nr --argjson b "${baseline_usage}" --argjson c "${candidate_usage}" '"effort-native-usage-difference: candidate \($c.total_tokens - $b.total_tokens) processed tokens against baseline"' ;;
    esac
    echo 'effort-unavailable: billing cost is unknown; retained native counters are observations only'
  else
    printf 'effort-unavailable: %s\n' \
      'tokens and cost: no reusable session accounting (SEED-345 effort comparison) is available here; raw usage stays in each attempt'"'"'s events-turn-*.jsonl and codex-*.jsonl records'
  fi
}

native_comparison_verdict_unknowns() {
  local observations=$1 arm turns
  for arm in baseline candidate; do
    turns=$(native_comparison_verdict_unobserved "${observations}" "${arm}")
    [[ -z ${turns} ]] || printf 'unknown: the %s arm'"'"'s %s: not observed%s\n' "${arm}" "${turns}" \
      "$(native_comparison_verdict_stop "${observations}" "${arm}")"
    [[ $(native_observation_field "${observations}" "${arm}-session-record") == present ]] \
      || printf 'unknown: the %s arm'"'"'s applied settings and workers: the host left no readable session record\n' "${arm}"
  done
}

native_comparison_verdict_recovery() {
  local observations=$1 arm case_name stop
  case ${native_comparison_verdict_outcome} in
    incomplete | not-comparable) ;;
    *) return 0 ;;
  esac
  printf 'recovery: this record stays %s as observed; it claims no outcome, equivalence or saving\n' \
    "${native_comparison_verdict_outcome}"
  for arm in baseline candidate; do
    stop=$(native_comparison_verdict_stop "${observations}" "${arm}")
    [[ -n ${stop} ]] || continue
    printf 'recovery: the %s arm stopped%s; the runner neither retried nor resumed it, so what its session did after its last observation is uncertain: read that arm'"'"'s attempt (events-turn-*.jsonl, stderr.log, final-state.txt) before relying on any of it\n' \
      "${arm}" "${stop}"
  done
  case_name=$(native_observation_value "${observations}" case)
  printf 'recovery: for a comparison, resolve the cause above and run a fresh pair of %s from the same frozen commits (--baseline %s --candidate %s) and the committed case basis; never resume a stopped session into this record\n' \
    "${case_name}" "$(native_observation_field "${observations}" baseline-payload)" \
    "$(native_observation_field "${observations}" candidate-payload)"
}
