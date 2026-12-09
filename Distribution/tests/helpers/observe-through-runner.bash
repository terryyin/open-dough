#!/usr/bin/env bash
# What a check meets inside the runner. A substitute check records it, and the
# record stands only when the real runner passed that check silently.

# observe_through_runner CHECKS [NAME=VALUE…] runs the substitute checks in
# CHECKS through the real runner, in the caller's environment changed as given,
# and fails with the runner's report unless they pass silently.
observe_through_runner() {
  local checks=$1 runner_source run_status=0
  shift
  runner_source=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
  env "$@" OPEN_DOUGH_TEST_DIR="${checks}" "${BASH}" "${runner_source}/scripts/test.sh" \
    > "${checks}.log" 2>&1 || run_status=$?
  if ((run_status != 0)) || [[ -s ${checks}.log ]]; then
    printf 'FAIL: the runner did not pass the observing check silently (status %s):\n' \
      "${run_status}" >&2
    cat -- "${checks}.log" >&2
    exit 1
  fi
}
