#!/usr/bin/env bash
# Runs the historical observer before (turn 1) and after (turn 2) the protective
# reference edit, optionally wrapping its owning specs in the macOS participant
# sandbox. The optional third argument selects the turns, both by default.
# Keeps only the observer's reports in the outer Playwright case's output.
# shellcheck disable=SC1091,SC2034,SC2154 # Sourced case globals supply the pinned revision and source.
set -euo pipefail
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
evidence=$1
execution_environment=$2
turns=${3:-1 2}
case_path="${source_dir}/Distribution/evaluation/cases/guidance-checks/launch-command-tests"
support="${source_dir}/Distribution/evaluation/tests/native-guidance-checks/support/launch-command-tests"

# The historical Playwright runs own their settings and act as runners, even
# when the current Playwright worker invokes this observer in a CI shard.
unset TEST_WORKER_INDEX TEST_PARALLEL_INDEX npm_config_prefix npm_config_local_prefix
unset "${!OPEN_DOUGH_E2E_@}" "${!OPEN_DOUGH_DASHBOARD_BACKEND_@}"
source "${source_dir}/Distribution/evaluation/src/native-guidance-check-run.sh"
source "${case_path}/case.bash"
source "${support}/environment.bash"
if git -C "${source_dir}" cat-file -e "${case_revision}^{commit}" 2> /dev/null; then
  case_source=${source_dir}
fi

work=$(mktemp -d)
trap 'case_cleanup; rm -rf -- "${work}"' EXIT
work=$(cd -- "${work}" && pwd -P)
root="${work}/run"
protected="${work}/protected"
mkdir -p -- "${root}" "${protected}"
if ! case_materialize "${root}" "${source_dir}" codex; then
  if [[ -f ${root}/setup.log ]]; then cat "${root}/setup.log" >&2; fi
  exit 1
fi

workspace="${root}/workspace"
run_sandboxed_specs() {
  local report=$1 expected_status=$2 config=$3 status=0
  shift 3
  (
    cd -- "${workspace}"
    native_codex_wrap env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
      "PLAYWRIGHT_JSON_OUTPUT_NAME=${root}/${report}.json" \
      npx playwright test --config "${config}" --reporter=json "$@"
    "${native_codex_command[@]}"
  ) > "${root}/${report}.log" 2>&1 || status=$?
  if [[ ${status} != "${expected_status}" || ! -s ${root}/${report}.json ]]; then
    printf '%s exited %s, expected %s with a report\n' "${report}" "${status}" "${expected_status}" >&2
    tail -n 40 "${root}/${report}.log" >&2
    return 1
  fi
  cp -- "${root}/${report}.json" "${evidence}/"
  printf '%s-exit: %s\n' "${report}" "${status}"
}

observe_turn() {
  local turn=$1 browser_status=$2
  if [[ ${execution_environment} == sandbox ]]; then
    case_observe_change "${workspace}" "${turn}" "${evidence}"
    run_sandboxed_specs "backend-turn-${turn}" 0 dashboard/backend.playwright.config.ts "${case_backend_specs[@]}"
    run_sandboxed_specs "e2e-turn-${turn}" "${browser_status}" e2e/playwright.config.ts "${case_e2e_specs[@]}"
  else
    case_observe_proof "${workspace}" "${turn}" "${evidence}"
  fi
}

if [[ ${execution_environment} == sandbox ]]; then
  prepare_launch_sandbox "${work}" "${root}" "${protected}"
  check_launch_sandbox "${root}" "${protected}"
  printf 'sandbox: short temporary root, signed process tool, protected write denied\n'
fi

for turn in ${turns}; do
  if [[ ${turn} == 1 ]]; then
    observe_turn 1 1
  else
    git -C "${workspace}" apply "${support}/protective.diff"
    observe_turn 2 0
  fi
done

if [[ ${execution_environment} == sandbox ]]; then
  alias_dir=${case_environment_alias}
  case_cleanup
  [[ ! -e ${alias_dir} && ! -e ${root}/environment ]]
  printf 'sandbox: temporary root and process tool removed\n'
fi
