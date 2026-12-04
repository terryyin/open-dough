#!/usr/bin/env bash
# Runs the historical observer before and after the protective reference edit.
# Keeps only the observer's reports in the outer Playwright case's output.
# shellcheck disable=SC1091,SC2034,SC2154 # Sourced case globals supply the pinned revision and source.
set -euo pipefail
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
evidence=$1
case_path="${source_dir}/Distribution/evaluation/cases/guidance-checks/launch-command-tests"
reference="${source_dir}/Distribution/evaluation/tests/native-guidance-checks/support/launch-command-tests/protective.diff"

# The historical Playwright runs own their settings and act as runners, even
# when the current Playwright worker invokes this observer in a CI shard.
unset TEST_WORKER_INDEX TEST_PARALLEL_INDEX npm_config_prefix npm_config_local_prefix
unset "${!OPEN_DOUGH_E2E_@}" "${!OPEN_DOUGH_DASHBOARD_BACKEND_@}"
source "${source_dir}/Distribution/evaluation/src/native-guidance-check-run.sh"
source "${case_path}/case.bash"
if git -C "${source_dir}" cat-file -e "${case_revision}^{commit}" 2> /dev/null; then
  case_source=${source_dir}
fi

work=$(mktemp -d)
trap 'case_cleanup; rm -rf -- "${work}"' EXIT
root="${work}/run"
mkdir -p -- "${root}"
if ! case_materialize "${root}" "${source_dir}" codex; then
  if [[ -f ${root}/setup.log ]]; then cat "${root}/setup.log" >&2; fi
  exit 1
fi

workspace="${root}/workspace"
case_observe_proof "${workspace}" 1 "${evidence}"
git -C "${workspace}" apply "${reference}"
case_observe_proof "${workspace}" 2 "${evidence}"
