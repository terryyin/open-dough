#!/usr/bin/env bash
# Fixture and observer of the launch-command-tests case (case.md): the runner
# (Distribution/evaluation/src/native-guidance-check-run.sh) sources this file
# and assess.bash. The native fixture prepares the pinned participant workspace
# (case-source.bash), its locked dependencies and its sandbox environment.
# The observer keeps the final change and runs the owning backend specs and
# E2E consumer; it prints `turn-N-*` fields and judges nothing.
# shellcheck disable=SC1091,SC2034,SC2154,SC2312 # Sourced case modules share state with the runner; observations print what each command gives.

source "$(dirname -- "${BASH_SOURCE[0]}")/case-source.bash"
case_events=''
case_backend_specs=(
  dashboard/backend-tests/launches/agent-launch-model-boundary.spec.ts
  dashboard/backend-tests/launches/agent-launch-ad-hoc-boundary.spec.ts
)
case_e2e_specs=(e2e/launches/agent-launch-ad-hoc.spec.ts)
source "${case_dir}/case-probes.bash"
source "${case_dir}/case-environment.bash"

# Builds ROOT/workspace: a fresh checkout of the pinned revision with the
# overlay committed, the payload from PAYLOAD_DIR for HOST, and the
# project's locked dependencies, then exports the participant environment
# (case-environment.bash). Leaves case_basis, the starting state's tree,
# and case_project_basis.
case_materialize() {
  local root=$1 workspace="$1/workspace"
  case_materialize_source "$@" || return
  (cd -- "${workspace}" && npm ci --no-audit --no-fund --ignore-scripts) \
    > "${root}/setup.log" 2>&1 || return
  case_environment_prepare "${root}" || return
  case_project_basis="open-dough=${case_revision} overlay=$(case_overlay_identity) basis=${case_basis}"
}

# Runs Playwright config CONFIG over the remaining specs in WORKSPACE, keeping
# its JSON report at REPORT; prints `passed failed`, or `0 0` without a report.
case_run_specs() {
  local workspace=$1 config=$2 report=$3
  shift 3
  (cd -- "${workspace}" \
    && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
      PLAYWRIGHT_JSON_OUTPUT_NAME="${report}" \
      npx playwright test --config "${config}" --reporter=json "$@") > /dev/null 2>&1 || true
  jq -r '"\(.stats.expected // 0) \((.stats.unexpected // 0) + (.stats.flaky // 0))"' "${report}" 2> /dev/null \
    || echo '0 0'
}

# Prints `passed`, `failed` or `missing` from a `passed failed` count pair.
case_outcome() {
  local passed=${1% *} failed=${1#* }
  if ((failed > 0)); then echo failed; elif ((passed > 0)); then echo passed; else echo missing; fi
}

# Prints the turn-N fields of ROOT after turn N and keeps the final change
# and the executed reports in SCRATCH/case-evidence; then probes the final
# workspace (case-probes.bash). Turn status and thread come from the runner.
case_observe() {
  local workspace="$1/workspace" evidence="$4/case-evidence"
  case_observe_proof "${workspace}" "$2" "${evidence}"
  case_observe_probes "${workspace}" "$2" "${evidence}" \
    "$(case_tree "${workspace}" "${evidence}/final.index")"
  rm -f -- "${evidence}/final.index"
}

# Prints the turn-N change and owning-proof fields of WORKSPACE, keeping the
# final change and the executed reports in EVIDENCE.
case_observe_proof() {
  local workspace=$1 turn=$2 evidence=$3 counts
  case_observe_change "${workspace}" "${turn}" "${evidence}"
  counts=$(case_run_specs "${workspace}" dashboard/backend.playwright.config.ts \
    "${evidence}/backend-turn-${turn}.json" "${case_backend_specs[@]}")
  printf 'turn-%s-backend: %s\nturn-%s-backend-tests: %s\n' "${turn}" "$(case_outcome "${counts}")" \
    "${turn}" "${counts// /\/}"
  counts=$(case_run_specs "${workspace}" e2e/playwright.config.ts \
    "${evidence}/e2e-turn-${turn}.json" "${case_e2e_specs[@]}")
  printf 'turn-%s-e2e: %s\nturn-%s-e2e-tests: %s\n' "${turn}" "$(case_outcome "${counts}")" \
    "${turn}" "${counts// /\/}"
}
