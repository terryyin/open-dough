#!/usr/bin/env bash
# The launch-command participant environment rolls back a failed setup and
# cleans up after use. On macOS the real sandbox denies the original process
# tool and writes to protected source; the short temporary path still fits
# the pinned GitHub owner's socket. The launch reports run in e2e/distribution/.
# shellcheck disable=SC1091,SC2154,SC2312 # Sourced support, runner and case globals; checks read what each command gives.
set -euo pipefail
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../../.." && pwd)
case_path="${source_dir}/Distribution/evaluation/cases/guidance-checks/launch-command-tests"
source "${case_path}/case-environment.bash"
# shellcheck disable=SC2218 # The system mktemp; the recording override below comes later.
work=$(mktemp -d)
trap 'case_cleanup; rm -rf -- "${work}"' EXIT
work=$(cd -- "${work}" && pwd -P)
outer_path=${PATH} outer_tmpdir=${TMPDIR-}

# A setup step that fails leaves no alias, tool or arm temporary files.
# shellcheck disable=SC2329 # Invoked by case_environment_prepare.
mktemp() { command mktemp "$@" | tee -a "${work}/made"; }
touch "${work}/blocked"
if case_environment_prepare "${work}/blocked" 2> /dev/null; then
  echo 'FAIL: preparing under a file succeeded' >&2
  exit 1
fi
unset -f mktemp
[[ -s ${work}/made && ${PATH} == "${outer_path}" && ${TMPDIR-} == "${outer_tmpdir}" ]]
while IFS= read -r made; do [[ ! -e ${made} ]]; done < "${work}/made"

# A prepared environment exports a short TMPDIR alias and PATH; cleanup
# restores both and removes the alias, tool and temporary files.
mkdir -p -- "${work}/bare"
case_environment_prepare "${work}/bare"
alias_dir=${case_environment_alias}
[[ ${TMPDIR} == "${alias_dir}/t" && -L ${alias_dir}/t && -d ${work}/bare/environment/tmp ]]
((${#TMPDIR} < 30))
[[ ${PATH} == "${work}/bare/environment/bin:${outer_path}" ]]
case_cleanup > "${work}/cleanup.out"
[[ ! -s ${work}/cleanup.out ]]
[[ ${PATH} == "${outer_path}" && ${TMPDIR-} == "${outer_tmpdir}" ]]
[[ ! -e ${alias_dir} && ! -e ${work}/bare/environment ]]

if [[ $(uname -s) == Darwin ]]; then
  source "${source_dir}/Distribution/evaluation/src/native-codex.sh"
  source "${source_dir}/Distribution/evaluation/cases/delivery-evidence/delivery-evidence-native-payload.sh"
  source "${source_dir}/Distribution/evaluation/tests/native-guidance-checks/support/launch-command-tests/environment.bash"
  export NATIVE_GUIDANCE_CHECK_OPEN_DOUGH_SOURCE=${source_dir}
  source "${case_path}/case-source.bash"
  root="${work}/run"
  protected="${work}/protected"
  mkdir -p -- "${root}" "${protected}"
  case_materialize_source "${root}" "${source_dir}" codex
  case_environment_prepare "${root}"
  prepare_launch_sandbox "${work}" "${root}" "${protected}"
  check_launch_sandbox "${root}" "${protected}"
  [[ ! -e ${root}/workspace/node_modules && ! -e ${root}/setup.log ]]

  # The predecessor's boundaries: the original ps is denied, and the arm's own
  # temporary directory is too long for the pinned GitHub owner's socket.
  native_codex_wrap env "PATH=${outer_path}" node -e '
    const result = require("node:child_process").spawnSync("ps", ["-axo", "pid=,pgid=,stat="], {encoding:"utf8"});
    require("node:assert/strict").equal(result.error?.code, "EPERM");'
  "${native_codex_command[@]}"
  native_codex_wrap node --input-type=module - "${TMPDIR}/endpoint-short" "${root}/environment/tmp/endpoint-long"
  (cd -- "${root}/workspace" && "${native_codex_command[@]}") << 'JS'
import assert from 'node:assert/strict';
import { EndpointBinding, newSocketName } from './Distribution/src/skills/dough-execute-plan/scripts/github-request-owner-endpoint.mjs';
const binding = root => new EndpointBinding({DOUGH_GITHUB_REQUEST_OWNER_ROOT:root, PATH:'/usr/bin:/bin', HOME:root, GH_HOST:'github.com'});
assert.ok(Buffer.byteLength(`${await binding(process.argv[2]).directory()}/${newSocketName()}`) <= 103);
await assert.rejects(binding(process.argv[3]).directory(), error => error.failure?.cause === 'path-too-long');
JS
  alias_dir=${case_environment_alias}
  case_cleanup
  [[ ${PATH} == "${outer_path}" && ${TMPDIR-} == "${outer_tmpdir}" ]]
  [[ ! -e ${alias_dir} && ! -e ${root}/environment ]]
fi
