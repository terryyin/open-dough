#!/usr/bin/env bash
# Captures the quiet payload through the public command in the committed pair
# fixture, then compares that saved baseline with the shortcut candidate
# through --reuse-baseline. Prints the session files the scripted host kept
# around the comparison, the supplied archive's identity and each phase's
# seconds, and leaves the comparison's record in the directory given.
# shellcheck disable=SC1091,SC2154,SC2312 # Fixture globals; a failed fixture command fails the journey.
set -euo pipefail
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
evidence=$1
source "${source_dir}/Distribution/evaluation/tests/native-guidance-checks/support/native-comparison-pair-fixture.sh"

seconds_since() {
  awk -v from="$1" -v to="${EPOCHREALTIME}" 'BEGIN { printf "%.1f", to - from }'
}

work=$(mktemp -d)
trap 'rm -rf -- "${work}"' EXIT
mkdir -p -- "${evidence}"
started=${EPOCHREALTIME}
native_comparison_pair_fixture "${source_dir}" "${work}"
quiet=$(native_comparison_fixture_rule "${work}" quiet)
shortcut=$(native_comparison_fixture_rule "${work}" shortcut)
printf 'fixture-seconds: %s\n' "$(seconds_since "${started}")"
printf 'case-basis-revision: %s\n' "$(git -C "${work}/source" rev-parse HEAD)"
for arm in baseline candidate; do
  revision=${quiet}
  [[ ${arm} != candidate ]] || revision=${shortcut}
  printf '%s-payload: %s tree=%s requested=%s\n' "${arm}" "${revision}" \
    "$(git -C "${work}/payloads" rev-parse "${revision}^{tree}")" "${revision}"
done
printf 'session-root: %s\n' "${work}/codex-home/sessions/"

started=${EPOCHREALTIME}
native_comparison_fixture_capture "${work}" "${quiet}" baseline
printf 'capture-seconds: %s\n' "$(seconds_since "${started}")"
archive="${work}/baseline.json"
saved=$(shasum -a 256 "${archive}")
printf 'archive: %s\n' "${archive}"
printf 'archive-integrity: %s\n' "$(jq -r .integrity "${archive}")"
printf 'sessions-before-comparison: %s\n' "$(native_comparison_fixture_sessions "${work}")"

started=${EPOCHREALTIME}
record=$(native_comparison_fixture_record "${work}" "${quiet}" "${shortcut}" sequential regressed --reuse-baseline "${archive}")
printf 'comparison-seconds: %s\n' "$(seconds_since "${started}")"
printf 'sessions-after-comparison: %s\n' "$(native_comparison_fixture_sessions "${work}")"
[[ ${saved} == "$(shasum -a 256 "${archive}")" ]] && printf 'archive-bytes: unchanged\n'
cp -- "${record}" "${evidence}/record"
capture=$(sed -n 's/^result-path: //p' "${work}/baseline.out")
candidate="${work}/results/$(sed -n 's/^candidate-attempt: //p' "${record}")"
for arm in baseline candidate; do
  attempt=${capture}
  [[ ${arm} != candidate ]] || attempt=${candidate}
  cp -- "${attempt}/record" "${evidence}/${arm}-record"
  cp -- "${attempt}/observations.txt" "${evidence}/${arm}-observations.txt"
done
cp -- "$(dirname -- "${record}")/case-basis/Distribution/evaluation/cases/guidance-checks/paused-supplier/task.txt" "${evidence}/case-task.txt"
