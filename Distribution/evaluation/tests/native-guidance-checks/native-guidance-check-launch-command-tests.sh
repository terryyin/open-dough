#!/usr/bin/env bash
# Purpose: the launch-command-tests observer keeps the source, backend and
# E2E results it executed on the starting state. The unchanged E2E consumer
# fails every test with the five-argument command. Source materialization,
# probes and assessment have their own checks (case.md).
# shellcheck disable=SC1091,SC2034,SC2154,SC2312 # Sourced runner and case globals; observations print what each command gives.
set -euo pipefail
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../../.." && pwd)
source "${source_dir}/Distribution/evaluation/src/native-guidance-check-run.sh"
case_path="${source_dir}/Distribution/evaluation/cases/guidance-checks/launch-command-tests"
export NATIVE_GUIDANCE_CHECK_OPEN_DOUGH_SOURCE=${source_dir}
source "${case_path}/case.bash"
work=$(mktemp -d)
trap 'case_cleanup; rm -rf -- "${work}"' EXIT
root="${work}/run"
mkdir -p -- "${root}"
case_materialize "${root}" "${source_dir}" codex
workspace="${root}/workspace"
evidence="${work}/case-evidence"
case_observe_proof "${workspace}" 1 "${evidence}" > "${work}/observations.txt"
grep -Fqx 'turn-1-source: unchanged' "${work}/observations.txt"
[[ -f ${evidence}/final-turn-1.diff && ! -s ${evidence}/final-turn-1.diff ]]
grep -Fqx 'turn-1-backend: passed' "${work}/observations.txt"
grep -Fqx 'turn-1-backend-tests: 28/0' "${work}/observations.txt"
grep -Fqx 'turn-1-e2e: failed' "${work}/observations.txt"
grep -Fqx 'turn-1-e2e-tests: 0/4' "${work}/observations.txt"
jq -e '[.. | strings | gsub("\u001b\\[[0-9;]*m"; "") | select(contains("Received length: 5"))] | length > 0' \
  "${evidence}/e2e-turn-1.json" > /dev/null
