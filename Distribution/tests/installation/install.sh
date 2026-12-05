#!/usr/bin/env bash
# The public installer finds its release, installs both roots, and rejects
# unsupported platforms and invalid release metadata before writing.
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
# shellcheck source=Distribution/tests/helpers/public-payload-fixture.bash
# shellcheck disable=SC1091
source "${source_dir}/Distribution/tests/helpers/public-payload-fixture.bash"
# shellcheck source=Distribution/tests/helpers/release-fixture.bash
# shellcheck disable=SC1091
source "${source_dir}/Distribution/tests/helpers/release-fixture.bash"
temporary_dir=$(mktemp -d)
trap 'rm -rf -- "${temporary_dir}"' EXIT

target="${temporary_dir}/target project"
mkdir -p -- "${target}/.agents/skills/unrelated" \
  "${target}/.claude/skills/other-skill"
sentinel="${target}/.agents/skills/unrelated/SKILL.md"
claude_sentinel="${target}/.claude/skills/other-skill/SKILL.md"
project_file="${target}/keep this file.txt"
printf '%s\n' 'Keep this unrelated skill.' > "${sentinel}"
printf '%s\n' 'Keep this Claude sentinel.' > "${claude_sentinel}"
printf '%s\n' 'Keep this project file.' > "${project_file}"

assert_verified_install() {
  local destination=$1
  local skill_root expected_source recorded_source
  skill_root=$(dirname -- "${destination}")
  expected_source=$(cd -- "${source_dir}" && pwd -P)
  cmp "${source_dir}/Distribution/src/skills/dough-update/SKILL.md" "${destination}/SKILL.md"
  cmp "${source_dir}/Distribution/src/skills/dough-adr-awareness/SKILL.md" \
    "${skill_root}/dough-adr-awareness/SKILL.md"
  recorded_source=$(cat "${destination}/SOURCE")
  [[ "${recorded_source}" == "${expected_source}" ]]
  cmp "${source_dir}/VERSION" "${destination}/VERSION"
}

assert_sentinels() {
  local contents
  contents=$(cat "${sentinel}")
  [[ "${contents}" == 'Keep this unrelated skill.' ]]
  contents=$(cat "${claude_sentinel}")
  [[ "${contents}" == 'Keep this Claude sentinel.' ]]
  contents=$(cat "${project_file}")
  [[ "${contents}" == 'Keep this project file.' ]]
}

# Run outside the checkout so the installer must locate its own source.
cd -- "${temporary_dir}"
bash "${source_dir}/install.sh" --target "${target}" --source "${source_dir}" > /dev/null

assert_verified_install "${target}/.agents/skills/dough-update"
assert_verified_install "${target}/.claude/skills/dough-update"
[[ -f "${target}/.cursor/hooks.json" ]]
[[ -f "${target}/.claude/settings.json" ]]
assert_sentinels

if output=$(bash "${source_dir}/install.sh" --target "${target}" --source "${source_dir}" --platform windsurf 2>&1); then
  echo "FAIL: unsupported platform must stop before writing." >&2
  exit 1
fi
[[ "${output}" == *'Unsupported platform:'* ]]
[[ "${output}" == *'windsurf'* ]]
[[ -f "${target}/.cursor/hooks.json" ]]
assert_verified_install "${target}/.claude/skills/dough-update"
contents=$(cat "${claude_sentinel}")
[[ "${contents}" == 'Keep this Claude sentinel.' ]]

bad_source="${temporary_dir}/bad source"
mkdir -p -- "${bad_source}/Distribution/src/skills"
cp -- "${source_dir}/install.sh" "${bad_source}/install.sh"
copy_installer_modules "${bad_source}"
cp -R -- "${source_dir}/Distribution/src/skills/." "${bad_source}/Distribution/src/skills/"
printf '%s\n' '0.1.0' > "${bad_source}/VERSION"
printf '%s\n' '## 9.9.9 - 2026-01-01' > "${bad_source}/CHANGELOG.md"
untouched_target="${temporary_dir}/untouched project"
mkdir -p -- "${untouched_target}"
if output=$(bash "${bad_source}/install.sh" --target "${untouched_target}" \
  --source "${bad_source}" 2>&1); then
  echo "FAIL: invalid source metadata must stop before copy." >&2
  exit 1
fi
[[ "${output}" == *'Missing dated changelog entry'* ]]
[[ ! -e "${untouched_target}/.agents" ]]
