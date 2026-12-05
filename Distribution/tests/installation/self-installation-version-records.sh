#!/usr/bin/env bash
# Exercise the real checker with a tiny tagged installation, ensuring the
# checked record agreement reaches its command and retaining the missing-tag case.
# shellcheck disable=SC2310,SC2312 # Expected refusals and read-only snapshots.
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
# shellcheck disable=SC1091
source "${source_dir}/Distribution/tests/helpers/path-state-snapshot.bash"

temporary_dir=$(mktemp -d)
temporary_dir=$(cd -- "${temporary_dir}" && pwd -P)
trap 'rm -rf -- "${temporary_dir}"' EXIT
target="${temporary_dir}/self installation"
node "${source_dir}/Distribution/tests/support/release-source.mjs" "${target}" << 'JSON'
{"revisions":[
  {"name":"tiny current tag","release":{"version":"0.1.10","taggedAt":"2026-09-01T00:00:00","marker":"current","declaration":"directory",
    "payload":{"dough-update/SKILL.md":"tiny updater","dough-guide/references/notes.md":"tiny reference"}}}
]}
JSON
git -C "${target}" -c advice.detachedHead=false checkout --quiet v0.1.10
diff -r -- "${source_dir}/Distribution/src/install" "${target}/Distribution/src/install"
mkdir -p -- "${target}/scripts"
cp -- "${source_dir}/scripts/check-self-installation.sh" "${source_dir}/scripts/check-self-installation-records.mjs" "${target}/scripts/"
/bin/bash "${target}/install.sh" --target "${target}" --source "file://${target}" --platform codex > /dev/null

agents="${target}/.agents/skills/dough-update"
claude="${target}/.claude/skills/dough-update"
for dest in "${agents}" "${claude}"; do
  cmp -s <(printf '%s\n' '0.1.10') "${dest}/VERSION"
  cmp -s <(printf '%s\n' "file://${target}") "${dest}/SOURCE"
  cmp -s <(printf '%s' 'tiny updater') "${dest}/SKILL.md"
  cmp -s <(printf '%s' 'tiny reference') "${dest}/../dough-guide/references/notes.md"
done

checker="${target}/scripts/check-self-installation.sh"
before=$(snapshot_path_state "${target}" --with-metadata)
/bin/bash "${checker}" "${target}"
[[ $(snapshot_path_state "${target}" --with-metadata) == "${before}" ]]

assert_checker_refuses() {
  local expected=$1 before output
  before=$(snapshot_path_state "${target}" --with-metadata)
  if output=$(/bin/bash "${checker}" "${target}" 2>&1); then
    echo 'FAIL: checker accepted incompatible records or absent tag' >&2
    exit 1
  fi
  if [[ ${output} != "${expected}" ]]; then
    echo "FAIL: expected checker diagnostic: ${expected}; got: ${output}" >&2
    exit 1
  fi
  [[ $(snapshot_path_state "${target}" --with-metadata) == "${before}" ]]
}

printf '%s\n' '0.1.1' > "${claude}/VERSION"
assert_checker_refuses "Self-installation record disagreement: ${agents}/VERSION 0.1.10 ${claude}/VERSION 0.1.1"

printf '%s\n' '9.9.9' > "${agents}/VERSION"
printf '%s\n' '9.9.9' > "${claude}/VERSION"
assert_checker_refuses "No numeric release tag v9.9.9 in ${target}"
