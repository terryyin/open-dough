#!/usr/bin/env bash
set -euo pipefail
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
# shellcheck disable=SC1091
# shellcheck source=Distribution/tests/helpers/public-payload-fixture.bash
source "${source_dir}/Distribution/tests/helpers/public-payload-fixture.bash"
# shellcheck disable=SC1091
# shellcheck source=Distribution/tests/helpers/release-fixture.bash
source "${source_dir}/Distribution/tests/helpers/release-fixture.bash"

temporary_dir=$(mktemp -d)
trap 'rm -rf -- "${temporary_dir}"' EXIT
cd -- "${temporary_dir}"

helper="${source_dir}/Distribution/src/install/open-dough-release.sh"
fixture="${temporary_dir}/fixture.git"
# The shared "small" release source in Distribution/tests/support/release-sources.mjs.
node "${source_dir}/Distribution/tests/support/release-source.mjs" "${fixture}" small
fixture=$(cd -- "${fixture}" && pwd -P)
expected_source=${fixture}

# The project's own origin remote: the shared "client origin" release source,
# whose 9.9.9 must never be read in place of the recorded source.
decoy="${temporary_dir}/client-origin.git"
node "${source_dir}/Distribution/tests/support/release-source.mjs" "${decoy}" \
  'client origin'

trace_file="${temporary_dir}/trace.log"
rm -f -- "${trace_file}"
export OPEN_DOUGH_TRACE="${trace_file}"

# A recorded-latest installation in a project whose origin is the decoy.
prepare_recorded_latest() {
  local target=$1
  prepare_target "${target}"
  git -C "${target}" init --quiet
  git -C "${target}" remote add origin "${decoy}"
  bash "${helper}" apply --url "${fixture}" --target "${target}" \
    --platform cursor > /dev/null
}

assert_complete_latest() {
  local dest=$1
  local source=$2
  local recorded installed_version
  installed_version=$(cat -- "${dest}/VERSION")
  [[ "${installed_version}" == '0.1.10' ]]
  grep -Fq 'open-dough-payload payload-0.1.10' "${dest}/SKILL.md"
  recorded=$(cat "${dest}/SOURCE")
  if [[ "${recorded}" != "${source}" ]]; then
    echo "FAIL: SOURCE is ${recorded}, expected ${source}" >&2
    exit 1
  fi
  if ! grep -qx "apply-force ${dest}" "${trace_file}"; then
    echo "FAIL: trace missing apply-force ${dest}" >&2
    cat "${trace_file}" >&2
    exit 1
  fi
  if ! grep -q '^install ' "${trace_file}"; then
    echo "FAIL: trace missing install line" >&2
    cat "${trace_file}" >&2
    exit 1
  fi
}

run_force_apply() {
  local target=$1
  local apply_tmp=$2
  local status
  rm -rf -- "${apply_tmp}"
  mkdir -p -- "${apply_tmp}"
  : > "${trace_file}"
  set +e
  TMPDIR="${apply_tmp}" bash "${helper}" apply --target "${target}" \
    --platform cursor --force 2> "${apply_tmp}/apply.stderr"
  status=$?
  set -e
  if [[ ${status} -ne 0 ]]; then
    echo "FAIL: force apply exited ${status} for ${target}" >&2
    cat "${apply_tmp}/apply.stderr" >&2 || true
    cat "${trace_file}" >&2 || true
    return "${status}"
  fi
  if [[ -s "${apply_tmp}/apply.stderr" ]]; then
    cat "${apply_tmp}/apply.stderr" >&2
  fi
  # Diagnostic stderr must not count as leftover installer temp work.
  rm -f -- "${apply_tmp}/apply.stderr"
}

assert_force_success() {
  local output=$1
  local dest=$2
  local target=$3
  local apply_tmp=$4
  local source=$5
  if [[ "${output}" != *"Source: ${source}"* ]]; then
    echo "FAIL: force output missing Source: ${source}" >&2
    printf '%s\n' "${output}" >&2
    exit 1
  fi
  if [[ "${output}" == *"${decoy}"* ]]; then
    echo "FAIL: force output mentions decoy remote ${decoy}" >&2
    exit 1
  fi
  if [[ "${output}" != *'explicit force'* ]]; then
    echo "FAIL: force output missing explicit-force outcome" >&2
    printf '%s\n' "${output}" >&2
    exit 1
  fi
  assert_complete_latest "${dest}" "${source}"
  assert_sentinels "${target}"
  assert_owned_tmp_empty "${apply_tmp}" 'explicit force'
}

equal_target="${temporary_dir}/equal project"
prepare_recorded_latest "${equal_target}"
equal_dest="${equal_target}/.agents/skills/dough-update"
equal_tmp="${temporary_dir}/equal-tmp"
output=$(run_force_apply "${equal_target}" "${equal_tmp}")
assert_force_success "${output}" "${equal_dest}" "${equal_target}" \
  "${equal_tmp}" "${expected_source}"
# Force must reinstall managed roots; do not confuse hook "already current" text.
if [[ "${output}" == *': already current; left unwritten.'* ]]; then
  echo 'FAIL: equal-version force must not skip managed roots as already current.' >&2
  printf '%s\n' "${output}" >&2
  exit 1
fi
# Force creates no project configuration where none existed.
created_configs=$(find "${equal_target}" -name 'open-dough.json' -print)
[[ -z "${created_configs}" ]]

# The pinned installer's failure propagates through apply without a success outcome.
chmod a-w "${equal_dest}/VERSION"
if failure=$(bash "${helper}" apply --url "${fixture}" --target "${equal_target}" --platform cursor --force 2>&1); then
  echo 'FAIL: apply succeeded after the installer could not certify the payload.' >&2
  exit 1
fi
[[ ${failure} == *'Failed to write installation records after replacement started.'* ]]
[[ ${failure} == *'explicit --force reinstall'* ]]
[[ ${failure} != *'Outcome: installed'* ]]
