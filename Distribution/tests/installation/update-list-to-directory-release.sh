#!/usr/bin/env bash
# Tiny list-era release to directory-format release, with a newly shipped
# nested reference, dropped legacy file, no-write repeat and invalid refusal.
# shellcheck disable=SC2310,SC2312 # The refusal is expected; snapshots are read-only.
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
# shellcheck disable=SC2034 # Sourced fixture uses independent delivery facts.
managed_files=(dough-update/SKILL.md dough-update/references/directory-only.md)
# shellcheck disable=SC1091
source "${source_dir}/Distribution/tests/helpers/release-fixture.bash"
# shellcheck disable=SC1091
source "${source_dir}/Distribution/tests/helpers/publication-update-proof.bash"

temporary_dir=$(mktemp -d)
temporary_dir=$(cd -- "${temporary_dir}" && pwd -P)
trap 'rm -rf -- "${temporary_dir}"' EXIT
directory_only='dough-update/references/directory-only.md'
legacy='dough-legacy-only/SKILL.md'
proposed='Distribution/proposed/dough-proposed/SKILL.md'

# Explicit payload facts select actual small files, not the current inventory
# under test. The invalid example varies only the incoming shipped entry.
build_fixture() {
  local fixture=$1 directory_added=$2
  node "${source_dir}/Distribution/tests/support/release-source.mjs" "${fixture}" << JSON
{"revisions":[
  {"name":"list era","release":{"version":"0.1.1","taggedAt":"2026-09-01T00:00:00","marker":"list-era","declaration":"grouped",
    "payload":{"dough-update/SKILL.md":"list updater","${legacy}":"legacy from 0.1.1"}}},
  {"name":"directory era","release":{"version":"0.1.2","taggedAt":"2026-09-02T00:00:00","marker":"directory",
    "payload":{"dough-update/SKILL.md":"directory updater",${directory_added}}},
    "files":{"${proposed}":"Proposed guidance"}}
]}
JSON
}

# Install using the older release's own tagged installer and drive apply from
# the incoming tag. These are real unchanged copies of the checkout modules.
install_list_era() {
  local fixture=$1 target=$2 candidate=$3 older_checkout source_url root checkout
  older_checkout="${target}-older"
  checkout_tagged_release "${fixture}" "${older_checkout}" 0.1.1
  checkout_tagged_release "${fixture}" "${candidate}" 0.1.2
  for checkout in "${older_checkout}" "${candidate}"; do
    diff -r -- "${source_dir}/Distribution/src/install" "${checkout}/Distribution/src/install"
  done
  source_url="file://${fixture}"
  prepare_target "${target}"
  write_project_configuration "${target}"
  /bin/bash "${older_checkout}/install.sh" --target "${target}" \
    --source "${source_url}" --platform codex > /dev/null
  for root in "${target}/.agents/skills" "${target}/.claude/skills"; do
    cmp -s <(printf '%s' 'list updater') "${root}/dough-update/SKILL.md"
    cmp -s <(printf '%s' 'legacy from 0.1.1') "${root}/${legacy}"
    cmp -s <(printf '%s\n' '0.1.1') "${root}/dough-update/VERSION"
    cmp -s <(printf '%s\n' "${source_url}") "${root}/dough-update/SOURCE"
    [[ ! -e "${root}/${directory_only}" && ! -e "${root}/dough-proposed" ]]
  done
}

apply_update() {
  /bin/bash "$1/Distribution/src/install/open-dough-release.sh" apply \
    --target "$2" --platform codex
}

fixture="${temporary_dir}/source"
target="${temporary_dir}/project"
candidate="${temporary_dir}/candidate"
build_fixture "${fixture}" "\"${directory_only}\": \"directory-only bytes\""
install_list_era "${fixture}" "${target}" "${candidate}"
cmp -s <(printf '%s' 'Proposed guidance') "${candidate}/${proposed}"

output=$(apply_update "${candidate}" "${target}")
[[ "${output}" == *'installed or updated the shared Codex/Cursor root and Claude Code to 0.1.2'* ]]
for root in "${target}/.agents/skills" "${target}/.claude/skills"; do
  cmp -s <(printf '%s' 'directory updater') "${root}/dough-update/SKILL.md"
  if ! cmp -s <(printf '%s' 'directory-only bytes') "${root}/${directory_only}"; then
    echo "FAIL: directory-only nested reference missing or different: ${root}/${directory_only}" >&2
    exit 1
  fi
  [[ ! -e "${root}/${legacy}" && ! -e "${root}/${legacy%%/*}" ]]
  [[ ! -e "${root}/dough-proposed" ]]
  cmp -s <(printf '%s\n' '0.1.2') "${root}/dough-update/VERSION"
  cmp -s <(printf '%s\n' "file://${fixture}") "${root}/dough-update/SOURCE"
done
assert_sentinels "${target}"
assert_project_configuration "${target}"

# At the equal version, apply leaves all project paths/bytes/modes/mtimes
# unchanged, including both complete installed records and nested files.
before=$(snapshot_path_state "${target}" --with-metadata)
output=$(apply_update "${candidate}" "${target}")
[[ "${output}" == *'both installations are current; no installer invocation or installed-file writes.'* ]]
[[ $(snapshot_path_state "${target}" --with-metadata) == "${before}" ]]

# An invalid marked directory is refused even when the baseline is valid.
invalid_fixture="${temporary_dir}/invalid-source"
invalid_target="${temporary_dir}/invalid-project"
invalid_candidate="${temporary_dir}/invalid-candidate"
build_fixture "${invalid_fixture}" '"dough-update/payload.test.mjs": "test material"'
install_list_era "${invalid_fixture}" "${invalid_target}" "${invalid_candidate}"
before=$(snapshot_path_state "${invalid_target}" --with-metadata)
if refusal=$(apply_update "${invalid_candidate}" "${invalid_target}" 2>&1); then
  echo 'FAIL: apply accepted test material in the shipped directory' >&2
  exit 1
fi
[[ "${refusal}" == *'Test material in shipped directory: dough-update/payload.test.mjs'* ]]
[[ "${refusal}" == *'Outcome: refused; preserved the selected installation.'* ]]
[[ $(snapshot_path_state "${invalid_target}" --with-metadata) == "${before}" ]]
