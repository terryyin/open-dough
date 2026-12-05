#!/usr/bin/env bash
# Credential-free preflight refusals and one interrupted arm through the actual
# runner. Pair verdict, effort and recovery decisions use retained evidence;
# the sole full launch here proves a stopped turn is never retried or resumed.
# shellcheck disable=SC1091,SC2154,SC2310,SC2312 # Sourced production helpers.
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../../.." && pwd)
source "${source_dir}/Distribution/evaluation/src/native-observation.sh"

work=$(mktemp -d)
trap 'rm -rf -- "${work}"' EXIT
entry=("${BASH}" "${source_dir}/Distribution/evaluation/src/native-guidance-check.sh")
refused_line='refused: no payload was frozen, no case materialized and no session started'

# Runs request NAME (the command that follows) into NAME.out and NAME.err
# and requires its refusal, exit 2, with ERROR among the reasons.
refuse() {
  local name=$1 error=$2 status=0
  shift 2
  "$@" > "${work}/${name}.out" 2> "${work}/${name}.err" || status=$?
  if [[ ${status} -ne 2 ]] || ! grep -Fqx "${refused_line}" "${work}/${name}.err" \
    || ! grep -Fq "error: ${error}" "${work}/${name}.err"; then
    printf 'FAIL: request %s was not refused with: %s (exit %s)\n' "${name}" "${error}" "${status}" >&2
    cat -- "${work}/${name}.out" "${work}/${name}.err" >&2
    exit 1
  fi
}

# A codex that marks any start: no refused request may reach it.
mkdir -p -- "${work}/tripwire"
printf '#!/usr/bin/env bash\ntouch %q\nexit 1\n' "${work}/tripwire/started" > "${work}/tripwire/codex"
chmod a+x "${work}/tripwire/codex"
tripwire_path=${work}/tripwire:${PATH}
PATH=${tripwire_path} refuse claude \
  'claude is not qualified for Native guidance checks: the runner drives only codex, and claude stays unqualified until its own native observations are obtained' \
  "${entry[@]}" --native claude --case paused-supplier --results-dir "${work}/refused"
PATH=${tripwire_path} refuse cursor 'cursor is not qualified for Native guidance checks' \
  "${entry[@]}" --native cursor --case doughnut-title-precedence --results-dir "${work}/refused"
PATH=${tripwire_path} refuse unknown-case 'no guidance-check case no-such-case; --list shows the cases' \
  "${entry[@]}" --native codex --case no-such-case --results-dir "${work}/refused"
PATH=${tripwire_path} refuse unknown-payload 'the candidate payload no-such-revision names no commit in' \
  "${entry[@]}" --native codex --case paused-supplier --baseline HEAD --candidate no-such-revision \
  --factor f --gain g --quality q --results-dir "${work}/refused"
[[ ! -e ${work}/tripwire/started && ! -e ${work}/refused ]]

# Without codex on PATH: each directory holding one is replaced by links to
# its other entries.
IFS=: read -ra directories <<< "${PATH}"
without_codex=()
for directory in "${directories[@]}"; do
  if [[ -e ${directory}/codex ]]; then
    mirror=$(mktemp -d "${work}/path.XXXXXX")
    for file in "${directory}"/*; do
      [[ ${file##*/} == codex ]] || ln -s -- "${file}" "${mirror}/"
    done
    directory=${mirror}
  fi
  without_codex+=("${directory}")
done
PATH=$(IFS=: && printf '%s' "${without_codex[*]}") refuse no-codex \
  'missing prerequisite: codex is not on PATH' \
  "${entry[@]}" --native codex --case paused-supplier --results-dir "${work}/refused"
[[ ! -e ${work}/refused ]]

# The smallest actual case with a missing prerequisite reaches production
# preflight without committing or copying the harness or a payload.
minimal_source="${work}/source"
case_path="${minimal_source}/Distribution/evaluation/cases/guidance-checks/paused-supplier"
mkdir -p -- "${case_path}"
printf '%s\n' 'case_preflight() {' "  echo 'paused-supplier: this host lacks the fixture prerequisite' >&2" \
  '  return 1' '}' > "${case_path}/case.bash"
source "${source_dir}/Distribution/evaluation/src/native-guidance-check-run.sh"
source "${source_dir}/Distribution/evaluation/src/native-guidance-check-preflight.sh"
preflight_status=0
PATH=${tripwire_path} native_guidance_check_preflight codex paused-supplier "${minimal_source}" "${work}/refused" \
  > "${work}/prerequisite.out" 2> "${work}/prerequisite.err" || preflight_status=$?
[[ ${preflight_status} -eq 1 ]]
grep -Fqx "${refused_line}" "${work}/prerequisite.err"
grep -Fq 'error: missing prerequisite of case paused-supplier' "${work}/prerequisite.err"
grep -Fqx 'paused-supplier: this host lacks the fixture prerequisite' "${work}/prerequisite.err"
[[ ! -e ${work}/tripwire/started && ! -e ${work}/refused ]]

# A single substitute host exits partway through the first resumed turn.
# Both the classified observation and the actual recorded turn count must
# stop there: an unobserved retry must not be hidden by the observation file.
mkdir -p -- "${work}/bin" "${work}/interrupted"
cp -- "${source_dir}/Distribution/evaluation/tests/native-harness/support/native-agent-paused-supplier.sh" "${work}/bin/codex"
chmod a+x "${work}/bin/codex"
export PATH="${work}/bin:${PATH}"
export CODEX_HOME="${work}/codex-home"
# The sourced native-run-owned watchdog reads these settings.
# shellcheck disable=SC2034
native_case_deadline=120
# shellcheck disable=SC2034
native_case_grace=5
if NATIVE_AGENT_PAUSED_SUPPLIER_RULE=completion NATIVE_AGENT_PAUSED_SUPPLIER_FAULT=interrupted \
  native_guidance_check_run_case paused-supplier "${source_dir}" "${work}/interrupted" "${work}/results"; then
  echo 'FAIL: interrupted arm passed' >&2
  exit 1
fi
attempt=${native_guidance_check_attempt}
observations="${attempt}/observations.txt"
grep -Fqx 'turn-2-status: failed' "${observations}"
grep -Fqx 'turn-2-stopped: native command exited 1; truncated terminal stream' "${observations}"
grep -Fqx 'turn-2-commands: unknown' "${observations}"
grep -Fqx 'turn-2-harness-inspected: unknown' "${observations}"
grep -Fqx 'assessment-status: fail' "${observations}"
if grep -q '^turn-3-' "${observations}"; then
  echo 'FAIL: a turn ran after the interrupted one' >&2
  exit 1
fi
for artifact in final-state.txt case-evidence/proof-1.log codex-session.jsonl events-turn-2.jsonl; do
  [[ -s ${attempt}/${artifact} ]] || {
    printf 'FAIL: interrupted attempt lacks %s\n' "${artifact}" >&2
    exit 1
  }
done
thread=$(native_observation_value "${attempt}/record" thread)
[[ $(grep -c '"type":"turn_context"' "${attempt}/codex-session.jsonl") -eq 2 ]]
[[ $(grep -c '"type":"turn_context"' "${work}"/codex-home/sessions/*/*/*/rollout-*-"${thread}".jsonl) -eq 2 ]]
grep -Fqx 'host-route: substitute' "${attempt}/record"

# Kept comparison records are native evidence.
for record in "${source_dir}"/Distribution/evaluation/cases/guidance-checks/*/comparisons/*.txt; do
  if grep -Eq '^(evidence: not native|(baseline|candidate)-host: .*substitute)' "${record}"; then
    printf 'FAIL: kept comparison %s came from a substitute host\n' "${record}" >&2
    exit 1
  fi
done
