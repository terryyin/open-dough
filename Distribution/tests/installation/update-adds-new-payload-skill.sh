#!/usr/bin/env bash
# A small real list-to-directory update, with both roots present or only the
# shared root installed. A newly delivered path must not overwrite client guidance.
# shellcheck disable=SC2310,SC2312 # Expected refusal and fixture observations.
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
# shellcheck disable=SC2034 # Sourced fixture uses independent delivery facts.
managed_files=(dough-update/SKILL.md dough-guide/SKILL.md dough-new/SKILL.md dough-new/references/nested.md)
# shellcheck disable=SC1091
source "${source_dir}/Distribution/tests/helpers/release-fixture.bash"
# shellcheck disable=SC1091
source "${source_dir}/Distribution/tests/helpers/publication-update-proof.bash"

temporary_dir=$(mktemp -d)
temporary_dir=$(cd -- "${temporary_dir}" && pwd -P)
trap 'rm -rf -- "${temporary_dir}"' EXIT
fixture="${temporary_dir}/source"
older_checkout="${temporary_dir}/older"
candidate="${temporary_dir}/candidate"
added_skill=dough-new
nested="${added_skill}/references/nested.md"

node "${source_dir}/Distribution/tests/support/release-source.mjs" "${fixture}" << JSON
{"revisions":[
  {"name":"list before the new skill","release":{"version":"0.1.1","taggedAt":"2026-09-01T00:00:00","marker":"before-new-skill","declaration":"grouped",
    "payload":{"dough-update/SKILL.md":"old updater","dough-guide/SKILL.md":"retained guide"}}},
  {"name":"directory with the new skill","release":{"version":"0.1.2","taggedAt":"2026-09-02T00:00:00","marker":"with-new-skill",
    "payload":{"dough-update/SKILL.md":"new updater","dough-guide/SKILL.md":"retained guide","${added_skill}/SKILL.md":"new skill","${nested}":"new nested reference"}}}
]}
JSON
source_url="file://${fixture}"
checkout_tagged_release "${fixture}" "${older_checkout}" 0.1.1
checkout_tagged_release "${fixture}" "${candidate}" 0.1.2
for checkout in "${older_checkout}" "${candidate}"; do
  # The tag's actual installer modules, not a stub or the full checkout's
  # comparator with its different implicit candidate inventory.
  diff -r -- "${source_dir}/Distribution/src/install" "${checkout}/Distribution/src/install"
done
helper="${candidate}/Distribution/src/install/open-dough-release.sh"

initial="${temporary_dir}/initial"
prepare_target "${initial}"
write_project_configuration "${initial}"
/bin/bash "${older_checkout}/install.sh" --target "${initial}" \
  --source "${source_url}" --platform codex > /dev/null
for root in "${initial}/.agents/skills" "${initial}/.claude/skills"; do
  cmp -s <(printf '%s' 'old updater') "${root}/dough-update/SKILL.md"
  cmp -s <(printf '%s' 'retained guide') "${root}/dough-guide/SKILL.md"
  cmp -s <(printf '%s\n' '0.1.1') "${root}/dough-update/VERSION"
  cmp -s <(printf '%s\n' "${source_url}") "${root}/dough-update/SOURCE"
  [[ ! -e ${root}/${added_skill} ]]
done

for predecessor in complete shared-root-only; do
  target="${temporary_dir}/${predecessor}"
  cp -R -- "${initial}" "${target}"
  claude_sentinel="${target}/.claude/skills/other-skill/SKILL.md"
  if [[ ${predecessor} == shared-root-only ]]; then
    mv -- "${target}/.claude/skills/other-skill" "${target}/.claude/other-skill"
    claude_sentinel="${target}/.claude/other-skill/SKILL.md"
    rm -rf -- "${target}/.claude/skills"
    [[ ! -e ${target}/.claude/skills ]]
  else
    collision="${target}/.claude/skills/${added_skill}/SKILL.md"
    mkdir -p -- "${collision%/*}"
    printf '%s\n' 'Local guidance.' > "${collision}"
    before=$(snapshot_path_state "${target}" --with-metadata)
    if refusal=$(/bin/bash "${helper}" apply --target "${target}" --platform codex 2>&1); then
      echo 'FAIL: update overwrote an unrelated file at a newly managed path.' >&2
      exit 1
    fi
    [[ "${refusal}" == *"Managed payload mismatch: ${target}/.claude/skills ${added_skill}/SKILL.md"* ]]
    [[ "${refusal}" == *'Outcome: refused; preserved the selected installation.'* ]]
    [[ $(snapshot_path_state "${target}" --with-metadata) == "${before}" ]]
    rm -r -- "${collision%/*}"
  fi

  output=$(/bin/bash "${helper}" apply --target "${target}" --platform codex)
  [[ "${output}" == *'installed or updated the shared Codex/Cursor root and Claude Code to 0.1.2'* ]]
  for root in "${target}/.agents/skills" "${target}/.claude/skills"; do
    cmp -s <(printf '%s' 'new updater') "${root}/dough-update/SKILL.md"
    cmp -s <(printf '%s' 'retained guide') "${root}/dough-guide/SKILL.md"
    cmp -s <(printf '%s' 'new skill') "${root}/${added_skill}/SKILL.md"
    if ! cmp -s <(printf '%s' 'new nested reference') "${root}/${nested}"; then
      echo "FAIL: added nested reference missing or different: ${root}/${nested}" >&2
      exit 1
    fi
    cmp -s <(printf '%s\n' '0.1.2') "${root}/dough-update/VERSION"
    cmp -s <(printf '%s\n' "${source_url}") "${root}/dough-update/SOURCE"
  done
  assert_sentinels "${target}" "${claude_sentinel}"
  assert_project_configuration "${target}"
done
