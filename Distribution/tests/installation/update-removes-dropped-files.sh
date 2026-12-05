#!/usr/bin/env bash
# A small real apply journey: install an older list payload, then remove only
# earlier delivered files on ordinary/explicit force updates.
# shellcheck disable=SC2310,SC2312 # Expected refusals run in conditions; snapshots use command substitution.
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
# Independent incoming delivery facts, not the production inventory.
# shellcheck disable=SC2034 # The fixture helper consumes these paths.
managed_files=(dough-update/SKILL.md new/nested/notes.md)
# shellcheck disable=SC1091
source "${source_dir}/Distribution/tests/helpers/release-fixture.bash"
# shellcheck disable=SC1091
source "${source_dir}/Distribution/tests/helpers/publication-update-proof.bash"

temporary_dir=$(mktemp -d)
temporary_dir=$(cd -- "${temporary_dir}" && pwd -P)
locked=''
trap '[[ -z "${locked}" ]] || chmod u+w "${locked}"; rm -rf -- "${temporary_dir}"' EXIT
fixture="${temporary_dir}/fixture"
baseline="${temporary_dir}/baseline"
ordinary="${temporary_dir}/ordinary"
edited="${temporary_dir}/edited"
failure="${temporary_dir}/failure"
older=dough-retired/references/a.md
directory_only=dough-directory-retired/c.md
dropped=dough-guide/extras/b.md
withheld=source-only/notes.md
wrapper=dough-makeme/scripts/select-makeme.mjs
notes=dough-guide/extras/own.md

# The real repository materializer consumes explicit tiny MakeMe release facts.
node "${source_dir}/Distribution/tests/support/release-source.mjs" "${fixture}" << JSON
{"revisions":[
  {"name":"directory history","release":{"version":"0.0.10","taggedAt":"2026-09-01T00:00:00","marker":"directory",
    "payload":{"dough-update/SKILL.md":"directory updater","${directory_only}":"directory retired"}}},
  {"name":"earlier list","release":{"version":"0.1.0","taggedAt":"2026-09-01T00:00:00","marker":"list","declaration":"grouped",
    "payload":{"dough-update/SKILL.md":"earlier updater","${older}":"earlier retired","${dropped}":"first B"}}},
  {"name":"recorded baseline","release":{"version":"0.1.1","taggedAt":"2026-09-01T00:00:00","marker":"baseline","declaration":"grouped",
    "payload":{"dough-update/SKILL.md":"baseline updater","${dropped}":"later B","${wrapper}":"retired wrapper","${withheld}":"source-only bytes"},
    "withheld":["${withheld}"]}},
  {"name":"incoming directory","release":{"version":"0.1.2","taggedAt":"2026-09-01T00:00:00","marker":"incoming",
    "payload":{"dough-update/SKILL.md":"incoming updater","new/nested/notes.md":"new reference"}}}
]}
JSON
recorded_source=$(cd -- "${fixture}" && pwd -P)
checkout_tagged_release "${fixture}" "${baseline}" 0.1.1
prepare_target "${ordinary}"
write_project_configuration "${ordinary}"
bash "${baseline}/install.sh" --target "${ordinary}" --source "${recorded_source}" --platform codex > /dev/null

# Keep the actual source-only bytes and stranded files from earlier deliveries.
for root in "${ordinary}/.agents/skills" "${ordinary}/.claude/skills"; do
  [[ $(cat "${root}/${dropped}") == 'later B' && -f "${root}/${wrapper}" && ! -e "${root}/${withheld}" ]]
  mkdir -p -- "${root}/${older%/*}" "${root}/${directory_only%/*}" "${root}/${withheld%/*}"
  printf '%s' 'earlier retired' > "${root}/${older}"
  printf '%s' 'directory retired' > "${root}/${directory_only}"
  printf '%s' 'client notes' > "${root}/${notes}"
  printf '%s' 'source-only bytes' > "${root}/${withheld}"
  [[ $(cat "${root}/dough-update/SOURCE") == "${recorded_source}" ]]
  [[ $(cat "${root}/dough-update/VERSION") == '0.1.1' ]]
done
cp -R -- "${ordinary}" "${edited}"
cp -R -- "${ordinary}" "${failure}"

# Full path/byte/mode/mtime snapshot, independent of release inventory.
snapshot() {
  node - "$1" << 'NODE'
const fs = require("node:fs");
const {join} = require("node:path");
const root = process.argv[2];
for (const path of [".", ...fs.readdirSync(root,{recursive:true})].sort()) {
  const file = join(root,path);
  const state = fs.lstatSync(file);
  console.log(JSON.stringify([path,state.mode,state.mtimeMs,state.isFile() ? fs.readFileSync(file).toString("base64") : null]));
}
NODE
}

helper="${fixture}/Distribution/src/install/open-dough-release.sh"
apply() {
  local target=$1
  shift
  /bin/bash "${helper}" apply --target "${target}" --platform codex "$@"
}

# Successful cleanup is reported after installation and before final outcome.
assert_replaced() {
  local target=$1 output=$2 native platform root path listed expected
  expected=$(printf '%s\n' "${older}" "${directory_only}" "${dropped}" "${wrapper}" | LC_ALL=C sort)
  for native in "codex:${target}/.agents/skills" "claude:${target}/.claude/skills"; do
    platform=${native%%:*}
    root=${native#*:}
    listed=$(printf '%s\n' "${output}" | awk \
      -v installed="${platform}: installed Open Dough guidance in ${root}" \
      -v heading="${platform}: removed files 0.1.2 no longer delivers from ${root}:" '
      index($0, installed)==1 {installed_seen=1}
      /^Outcome: installed/ {outcome_seen=1}
      $0==heading && installed_seen && !outcome_seen {listing=1; next}
      listing && /^  / {sub(/^  /,""); print; next}
      {listing=0}
    ' | LC_ALL=C sort)
    if [[ "${listed}" != "${expected}" ]]; then
      printf 'FAIL: unexpected removal listing:\n%s\nExpected:\n%s\nFull output:\n%s\n' "${listed}" "${expected}" "${output}" >&2
      exit 1
    fi
    [[ $(cat "${root}/dough-update/SKILL.md") == 'incoming updater' ]]
    [[ $(cat "${root}/new/nested/notes.md") == 'new reference' ]]
    for path in "${older}" "${directory_only}" "${dropped}" "${wrapper}" dough-retired dough-directory-retired dough-makeme; do
      [[ ! -e "${root}/${path}" ]]
    done
    [[ $(cat "${root}/${notes}") == 'client notes' ]]
    [[ $(cat "${root}/${withheld}") == 'source-only bytes' ]]
    [[ $(cat "${root}/dough-update/VERSION") == '0.1.2' ]]
    [[ $(cat "${root}/dough-update/SOURCE") == "${recorded_source}" ]]
  done
  [[ "${output}" == *'Outcome: installed'* ]]
  [[ "${output}" != *'filtering not recognized'* && "${output}" != *'promisor'* ]]
  assert_sentinels "${target}"
  assert_project_configuration "${target}"
}

printf '%s' 'edited shared leftover' > "${edited}/.agents/skills/${dropped}"
printf '%s' 'edited directory leftover' > "${edited}/.claude/skills/${directory_only}"
printf '%s' 'edited Claude leftover' > "${edited}/.claude/skills/${dropped}"
before=$(snapshot "${edited}")
if refusal=$(apply "${edited}" 2>&1); then
  echo 'FAIL: edited leftovers were accepted' >&2
  exit 1
fi
expected_refusal="codex: edited files at paths 0.1.2 no longer delivers in ${edited}/.agents/skills:
  ${dropped}
claude: edited files at paths 0.1.2 no longer delivers in ${edited}/.claude/skills:
  ${directory_only}
  ${dropped}
Ordinary update refuses without writes. Use --force to explicitly reinstall and remove them."
[[ "${refusal}" == *"${expected_refusal}"* && "${refusal}" == *'Outcome: refused; preserved the selected installation.'* ]]
[[ $(snapshot "${edited}") == "${before}" ]]
forced=$(apply "${edited}" --force 2>&1)
[[ "${forced}" == *'by explicit force.'* ]]
assert_replaced "${edited}" "${forced}"
updated=$(apply "${ordinary}" 2>&1)
[[ "${updated}" == *'installed or updated the shared Codex/Cursor root and Claude Code to 0.1.2.'* ]]
assert_replaced "${ordinary}" "${updated}"

# A real removal failure after a successful install propagates even when
# apply_release is invoked in a condition, and clears its own working state.
locked="${failure}/.agents/skills/${directory_only%/*}"
chmod 500 "${locked}"
apply_tmp="${temporary_dir}/apply-tmp"
mkdir -p -- "${apply_tmp}"
if failed=$(TMPDIR="${apply_tmp}" /bin/bash -c '
  set -euo pipefail
  modules=$1
  shift
  for name in platform register-hooks release-version release-resolve release-baseline release-leftovers release-apply; do
    source "$modules/open-dough-$name.sh"
  done
  if apply_release "$@"; then exit 99; else code=$?; fi
  [[ -z "${_open_dough_apply_work_root:-}" ]] || exit 98
  exit "$code"
' conditional-apply "${fixture}/Distribution/src/install" --target "${failure}" --platform codex --force 2>&1); then
  echo 'FAIL: failed cleanup appeared successful' >&2
  exit 1
else
  [[ $? == 1 ]]
fi
[[ "${failed}" == *'Cannot process release leftovers:'*'c.md'* ]]
[[ "${failed}" != *'Outcome: installed'* && "${failed}" != *"  ${directory_only}"* ]]
[[ $(cat "${locked}/c.md") == 'directory retired' ]]
assert_owned_tmp_empty "${apply_tmp}" 'apply'
chmod u+w "${locked}"
locked=''
