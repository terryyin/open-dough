#!/usr/bin/env bash
# A Dashboard Backend Test run started inside a cloud host's session hides that
# host's signals from its cases, whose own spec observes what they inherit.
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
temporary_dir=$(mktemp -d)
trap 'rm -rf -- "${temporary_dir}"' EXIT

cd -- "${source_dir}"
# The run is a chosen one of its own, so an outer CI split, deadline and record
# are not passed on.
if ! env -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u OPEN_DOUGH_DASHBOARD_BACKEND_DEADLINE_MS \
  -u OPEN_DOUGH_DASHBOARD_BACKEND_TIMES -u OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD \
  CLAUDE_CODE_REMOTE=true CODEX_CAAS_SESSION_ID=caas-1 CODEX_ENVIRONMENT_ID=env-1 \
  npm run --silent test:dashboard:backend -- \
  'dashboard/backend-tests/runtime/suite-environment[.]spec[.]ts$' \
  > "${temporary_dir}/run.log" 2>&1; then
  echo 'FAIL: a dashboard run inside a cloud host session did not pass:' >&2
  cat -- "${temporary_dir}/run.log" >&2
  exit 1
fi
