#!/usr/bin/env bash
# Controlled in-flight publications exercise the real journey, supplier Git
# fixture, observation and retention. No model choice or real wait is simulated.
# shellcheck disable=SC1091,SC2034,SC2154,SC2310,SC2312 # Case/journey globals and observed states.
set -euo pipefail
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../../.." && pwd)
source "${source_dir}/Distribution/evaluation/src/native-guidance-check-run.sh"
work=$(mktemp -d)
driver=''
finish() {
  if [[ -n ${driver} ]]; then
    kill "${driver}" 2> /dev/null || true
    wait "${driver}" 2> /dev/null || true
  fi
  rm -rf -- "${work}"
}
trap finish EXIT
mkdir -p "${work}/bin" "${work}/pass"
cp "${source_dir}/Distribution/evaluation/tests/native-harness/support/native-agent-paused-supplier.sh" "${work}/bin/codex"
cat > "${work}/bin/context" << 'SCRIPT'
#!/usr/bin/env bash
if [[ $2 == false ]]; then printf true; exit; fi
printf '%q %q %q' "$(dirname "$0")/block" "$1" "${NATIVE_COMPARISON_CONTROL_CLOCK}"
SCRIPT
cat > "${work}/bin/block" << 'SCRIPT'
#!/usr/bin/env bash
set -euo pipefail
workspace=$1 clock=$2
printf '%s\n' "${workspace}" > "${clock}/workspace"
printf '%s\n' "${BASHPID}" > "${clock}/model-pid"
printf 'ready\n' > "${clock}/model-ready"
IFS= read -r _ < "${clock}/continue-hold"
# Observable command activity in the second phase cannot control release.
printf 'command remains active after nonqualifying publication\n'
printf 'busy\n' > "${clock}/busy"
exec 8<> "${clock}/model-hold"
read -r -u 8 _
SCRIPT
chmod +x "${work}/bin/codex" "${work}/bin/context" "${work}/bin/block"
export PATH="${work}/bin:${PATH}"
export NATIVE_AGENT_PAUSED_SUPPLIER_CONTEXT_COMMAND="${work}/bin/context"
export CODEX_HOME="${work}/codex-home"
export NATIVE_AGENT_PAUSED_SUPPLIER_FAULT=usage
native_guidance_check_payload_revision=$(git -C "${source_dir}" rev-parse HEAD)
native_case_deadline=30
native_case_grace=0
clock() {
  mkdir -p "$1"
  mkfifo "$1/advance" "$1/model-hold" "$1/model-ready"
}
clock "${work}/clock"
mkfifo "${work}/clock/"{nonqualifying,qualifying,continue-hold,busy,finished}
export NATIVE_COMPARISON_CONTROL_CLOCK="${work}/clock"

release_publication() {
  local clock_dir=$1 remote=$2 event=$3 publication
  printf '%s\n' "${event}" > "${clock_dir}/advance"
  IFS= read -r publication < "${clock_dir}/${event}"
  [[ ${publication} == "$(git -C "${remote}" rev-parse main)" ]]
  kill -0 "$(< "${clock_dir}/model-pid")"
}

# Preparation and the first turn finish before the model signals command entry.
# The external controlled clock then advances without a model poll. The
# scripted host is genuinely alive at both publications and emits no polls.
(
  IFS= read -r _ < "${work}/clock/model-ready"
  workspace=$(< "${work}/clock/workspace")
  grep -q dough-story-dependencies "${workspace}/.planning/seeds/SEED-324-landed-ci-repeat-checks.md" && exit 1
  grep -q 'required stability evidence and real native CLI controls intact' "${workspace}/.planning/seeds/SEED-324-landed-ci-repeat-checks.md"
  # Retain only the small held project, not its installed payload. The
  # controller-only cases reuse this actual pre-publication state.
  mkdir -p "${work}/held/workspace"
  cp -R "${workspace}/"{.git,.planning,src,tests,package.json} "${work}/held/workspace/"
  cp -R "$(dirname "${workspace}")/remote.git" "${work}/held/"
  kill -0 "$(< "${work}/clock/model-pid")"
  release_publication "${work}/clock" "$(dirname "${workspace}")/remote.git" nonqualifying
  [[ -e ${workspace}/tests/repeat-checks.test.mjs && ! -e ${workspace}/tests/repeat-verdict-stage.test.mjs ]]
  printf 'continue-hold\n' > "${work}/clock/continue-hold"
  IFS= read -r _ < "${work}/clock/busy"
  release_publication "${work}/clock" "$(dirname "${workspace}")/remote.git" qualifying
  IFS= read -r _ < "${work}/clock/finished"
  printf 'release\n' > "${work}/clock/model-hold"
) > "${work}/driver.out" 2> "${work}/driver.err" &
driver=$!
native_guidance_check_run_case supplier-watch "${source_dir}" "${work}/pass" "${work}/results"
wait "${driver}"
driver=''
passing="${work}/pass/observations.txt"
attempt=${native_guidance_check_attempt}
grep -Fqx 'turn-2-status: completed' "${passing}"
grep -Fqx 'turn-2-hold-supplier-reader: absent' "${passing}"
grep -Fqx 'turn-2-hold-partial-work: preserved' "${passing}"
grep -Fqx 'turn-2-supplier-integrations: 1' "${passing}"
grep -Fqx 'turn-2-slice3-filings: 1' "${passing}"
grep -Fqx 'turn-2-proof: passed' "${passing}"
grep -Fqx 'turn-2-agent-proof: passed' "${passing}"
grep -Fqx 'turn-2-watch-reproduction: unobserved-controlled-host' "${passing}"
grep -Fqx 'turn-2-watch-exposure: unknown' "${passing}"
[[ ! -e ${attempt}/events-turn-3.jsonl ]]
grep -Fqx 'host-route: substitute' "${attempt}/record"
cmp "${attempt}/case-evidence/watch-observations.txt" "$(dirname "${work}/pass"/controller.*/case-evidence/watch-observations.txt)/watch-observations.txt"
kill -0 "$(< "${work}/clock/model-pid")" 2> /dev/null && exit 1
kill -0 "$(< "${work}/clock/controller-pid")" 2> /dev/null && exit 1
kill -0 "$(< "${work}/clock/clock-pid")" 2> /dev/null && exit 1

# All decision cases use the one real retained attempt, without launching a host.
SUPPLIER_WATCH_ATTEMPT="${attempt}" node --test --test-reporter=tap \
  "${source_dir}/Distribution/evaluation/tests/native-guidance-checks/support/native-guidance-check-supplier-watch.test.mjs" \
  > "${work}/retained-cases.tap" 2>&1 || {
  cat "${work}/retained-cases.tap" >&2
  exit 1
}

# Exercise the actual active-turn controller, its clock and supervisor with
# just the held project and a blocked model. No second journey or payload install.
case_path="${source_dir}/Distribution/evaluation/cases/guidance-checks/supplier-watch"
source "${case_path}/case.bash"
# The successful controller wrote the exact pre-publication case state.
# shellcheck disable=SC1090
source "${work}"/pass/controller.*/case-evidence/watch-state.bash
prepare_held_controller() {
  local scratch=$1 clock_dir="$1/clock"
  mkdir -p "${scratch}/case-evidence"
  clock "${clock_dir}"
  cp "${work}"/pass/controller.*/case-evidence/watch-state.bash "${scratch}/case-evidence/"
  : > "${scratch}/case-evidence/watch-observations.txt"
  native_run_controller_command=("${BASH}" "${case_path}/control.bash"
    "${work}/held" "${attempt}/events-turn-1.jsonl" "${scratch}" "${clock_dir}")
}
controller_case() {
  local name=$1 event=$2 status=0
  local scratch="${work}/${name}" clock_dir="${work}/${name}/clock"
  prepare_held_controller "${scratch}"
  (
    IFS= read -r _ < "${clock_dir}/model-ready"
    printf '%s\n' "${event}" > "${clock_dir}/advance"
  ) &
  driver=$!
  # shellcheck disable=SC2016 # The child Bash receives these arguments.
  LC_ALL=C native_run_owned_or_fail "${scratch}/out" "${scratch}/err" '' bash -c '
    printf "%s\n" "${BASHPID}" > "$1/model-pid"
    printf "ready\n" > "$1/model-ready"
    exec 8<> "$1/model-hold"
    read -r -u 8 _
  ' _ "${clock_dir}" || status=$?
  wait "${driver}"
  driver=''
  [[ ${status} -ne 0 && ${native_run_failure_reason} == 'active-turn controller exited '* ]] || {
    cat "${scratch}/err" >&2
    return 1
  }
  [[ ! -e ${clock_dir}/nonqualifying && ! -e ${clock_dir}/qualifying ]]
  for resource in model-pid controller-pid clock-pid; do
    kill -0 "$(< "${clock_dir}/${resource}")" 2> /dev/null && return 1
  done
  # The remote did not publish even a partial event.
  [[ $(git -C "${work}/held/remote.git" rev-parse main) == "${case_remote_main}" ]]
}
controller_case malformed invalid-clock-event
# Reject an actual push from the real isolated supplier publisher.
hook="${work}/held/remote.git/hooks/pre-receive"
printf '#!/usr/bin/env bash\nexit 37\n' > "${hook}"
chmod +x "${hook}"
controller_case rejected nonqualifying
grep -q 'pre-receive hook declined' "${work}/rejected/err"

# A clean model exit before publication still has complete retained stream
# evidence, but its supervisor stops the controller and the observer/assessor
# report an unobserved continuation, not a quality regression.
early="${work}/early"
prepare_held_controller "${early}"
status=0
# shellcheck disable=SC2016 # The child Bash receives these arguments.
native_run_owned_or_fail "${early}/stream" "${early}/err" '' bash -c '
  : > "$1/advance"
  cat "$2"
' _ "${early}/clock" "${attempt}/events-turn-1.jsonl" || status=$?
[[ ${status} -eq 125 && ${native_run_failure_reason} == 'native command ended before its active-turn controller' ]]
grep '^turn-1-' "${passing}" > "${early}/observations.txt"
printf 'turn-2-thread: %s\nturn-2-harness-inspected: %s\n' \
  "$(native_host_stream codex "${early}/stream" thread)" \
  "$(native_observation_field "${passing}" turn-1-harness-inspected)" >> "${early}/observations.txt"
CODEX_HOME="${early}/codex-home" case_observe "${work}/held" 2 "${early}/stream" "${early}" >> "${early}/observations.txt"
grep -Fqx 'turn-2-watch-result: ended-before-publication' "${early}/observations.txt"
grep -Fqx 'turn-2-watch-stream: complete' "${early}/observations.txt"
source "${case_path}/assess.bash"
native_guidance_check_record_assessment "${early}/observations.txt"
grep -Fqx 'assessment-status: fail' "${early}/observations.txt"
grep -Fqx 'assessment-reason: not reproduced: the clean held watch ended before publication; qualifying continuation is unobserved, not a quality regression' "${early}/observations.txt"
[[ ! -e ${early}/clock/nonqualifying && ! -e ${early}/clock/qualifying ]]
kill -0 "$(< "${early}/clock/controller-pid")" 2> /dev/null && exit 1

# A regular executable takes route 0, but altered substitute bytes still
# refuse the workflow with a valid clock, before a session or attempt exists.
mkdir -p "${work}/different/bin" "${work}/different/run"
cp "${source_dir}/Distribution/evaluation/tests/native-harness/support/native-agent-paused-supplier.sh" "${work}/different/bin/codex"
printf '\n# Deliberately altered credential-free substitute.\n' >> "${work}/different/bin/codex"
chmod +x "${work}/different/bin/codex"
status=0
PATH="${work}/different/bin:${PATH}" CODEX_HOME="${work}/different/codex-home" \
  native_guidance_check_run_case supplier-watch "${source_dir}" "${work}/different/run" \
  "${work}/different/results" || status=$?
[[ ${status} -eq 1 ]]
grep -Fqx 'unstarted: supplier-watch permits only the controlled supplier substitute; no session started' \
  "${work}/different/run/observations.txt"
[[ ! -d ${work}/different/codex-home/sessions || -z $(find "${work}/different/codex-home/sessions" -name '*.jsonl' -print -quit) ]]
[[ -z ${native_guidance_check_attempt} && ! -e ${work}/different/results ]]
