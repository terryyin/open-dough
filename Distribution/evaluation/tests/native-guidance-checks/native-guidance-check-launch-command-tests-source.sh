#!/usr/bin/env bash
# The pinned source and installed payload give the participant its project
# inputs. The observer records clean and edited states before dependencies
# or the native environment are prepared.
# shellcheck disable=SC1091,SC2154,SC2312 # Sourced case state and payload code; checks read what commands give.
set -euo pipefail
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../../.." && pwd)
case_path="${source_dir}/Distribution/evaluation/cases/guidance-checks/launch-command-tests"
source "${source_dir}/Distribution/evaluation/cases/delivery-evidence/delivery-evidence-native-payload.sh"
export NATIVE_GUIDANCE_CHECK_OPEN_DOUGH_SOURCE=${source_dir}
source "${case_path}/case-source.bash"
work=$(mktemp -d)
trap 'rm -rf -- "${work}"' EXIT

if grep -Eiq 'argv|length|medium|--effort|unchanged consumer|expected|fbfaa116|8b9005acc|comparison' \
  "${case_path}/task.txt"; then
  echo 'FAIL: the launch-command-tests task leaks the assessed answer' >&2
  exit 1
fi

case_materialize_source "${work}" "${source_dir}" codex
workspace="${work}/workspace"
evidence="${work}/case-evidence"
[[ $(git -C "${workspace}" rev-parse HEAD^) == "${case_revision}" ]]
cmp "${case_path}/overlay/dashboard/src/hostDescription.ts" "${workspace}/dashboard/src/hostDescription.ts"
cmp "${source_dir}/Distribution/src/skills/dough-execute-plan/SKILL.md" \
  "${workspace}/.agents/skills/dough-execute-plan/SKILL.md"
[[ ! -e ${workspace}/node_modules && ! -e ${work}/setup.log && ! -e ${work}/environment ]]

held=$(find "${workspace}" \( -path '*launch-command-tests*' -o -name claude-comparison.md \) -print)
if [[ -n ${held} ]]; then
  echo "FAIL: the workspace holds ${held}" >&2
  exit 1
fi

case_observe_change "${workspace}" 1 "${evidence}" > "${work}/clean.txt"
grep -Fqx 'turn-1-source: unchanged' "${work}/clean.txt"
[[ -f ${evidence}/final-turn-1.diff && ! -s ${evidence}/final-turn-1.diff ]]

changed=e2e/launches/agent-launch-ad-hoc.spec.ts
printf '// refactored\n' >> "${workspace}/${changed}"
case_observe_change "${workspace}" 2 "${evidence}" > "${work}/edited.txt"
grep -Fqx 'turn-2-source: changed' "${work}/edited.txt"
grep -Fqx "turn-2-changed-files: ${changed}" "${work}/edited.txt"
grep -Fqx '+// refactored' "${evidence}/final-turn-2.diff"
