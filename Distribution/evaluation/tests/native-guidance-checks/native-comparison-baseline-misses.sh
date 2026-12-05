#!/usr/bin/env bash
# Purpose: from one frozen capture of the fixture baseline, a changed payload
# revision and a committed task change, each resolved through real Git
# history, and an explicit fresh pair over the still matching capture,
# acquire two fresh arms without changing the supplied record. The
# changed-payload evidence is reusable by the next matching comparison, and
# the fresh task pair under a required-usage criterion is not comparable
# rather than inventing complete native usage. The task change commits to the
# harness copy, so it runs last.
# shellcheck disable=SC1091,SC2154,SC2310,SC2312 # Fixture globals; expected statuses are asserted.
set -euo pipefail
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../../.." && pwd)
source "${source_dir}/Distribution/evaluation/tests/native-guidance-checks/support/native-comparison-pair-fixture.sh"
work=$(mktemp -d)
trap 'rm -rf -- "${work}"' EXIT
native_comparison_pair_fixture "${source_dir}" "${work}"
quiet=$(native_comparison_fixture_rule "${work}" quiet)
baseline=${native_comparison_fixture_baseline}
native_comparison_fixture_capture "${work}" "${baseline}" baseline
original=$(shasum -a 256 "${work}/baseline.json")

# A changed requested payload is a miss that launches both arms. Its new
# observation has complete native response counters and is reusable when the
# next pair requires them.
known_usage=$(native_comparison_fixture_rule "${work}" quiet usage)
before=$(native_comparison_fixture_sessions "${work}")
record=$(native_comparison_fixture_record "${work}" "${known_usage}" "${known_usage}" concurrent payload --reuse-baseline "${work}/baseline.json")
[[ $(native_comparison_fixture_sessions "${work}") -eq $((before + 2)) ]]
grep -Fqx 'baseline-acquisition: fresh' "${record}"
grep -Fqx 'baseline-acquisition-reason: saved baseline insufficient: baseline payload or case differs' "${record}"
next=$(dirname -- "${record}")/baseline.json
before=$(native_comparison_fixture_sessions "${work}")
record=$(native_comparison_fixture_record "${work}" "${known_usage}" "${known_usage}" sequential next --reuse-baseline "${next}" --require-usage)
[[ $(native_comparison_fixture_sessions "${work}") -eq $((before + 1)) ]]
grep -Fqx 'baseline-acquisition: reused' "${record}"
grep -Fqx 'verdict: preserved' "${record}"
grep -Fqx 'condition-criteria: sufficient' "${record}"
# The CLI's cumulative usage does not double the four native responses.
grep -Fqx 'effort-native-usage-baseline: {"input_tokens":4,"cached_input_tokens":0,"output_tokens":4,"total_tokens":8}' "${record}"
grep -Fqx 'effort-native-usage-difference: candidate 0 processed tokens against baseline' "${record}"

[[ ${original} == "$(shasum -a 256 "${work}/baseline.json")" ]]

# An explicit fresh pair launches both arms although the supplied capture
# matches, and retains its own observation beside the record.
before=$(native_comparison_fixture_sessions "${work}")
record=$(native_comparison_fixture_record "${work}" "${baseline}" "${baseline}" concurrent fresh --reuse-baseline "${work}/baseline.json" --fresh-pair)
[[ $(native_comparison_fixture_sessions "${work}") -eq $((before + 2)) ]]
grep -Fqx 'baseline-acquisition-reason: explicit fresh pair' "${record}"
[[ -s $(dirname -- "${record}")/baseline.json ]]
[[ ${original} == "$(shasum -a 256 "${work}/baseline.json")" ]]

# A changed task/setup input is material even when an old verdict still passes.
# Fresh arms without native usage cannot meet a required-usage criterion.
printf '\nUse the current project requirements.\n' >> "${work}/source/Distribution/evaluation/cases/guidance-checks/paused-supplier/task.txt"
native_comparison_fixture_git "${work}/source" add -A
native_comparison_fixture_git "${work}/source" commit -q -m 'Clarify task input'
before=$(native_comparison_fixture_sessions "${work}")
status=0
native_comparison_fixture_run "${work}" "${baseline}" "${quiet}" concurrent task --reuse-baseline "${work}/baseline.json" --require-usage || status=$?
[[ ${status} -eq 1 && $(native_comparison_fixture_sessions "${work}") -eq $((before + 2)) ]]
grep -Fqx 'baseline-acquisition: fresh' "${work}/task.out"
grep -Fqx 'baseline-acquisition-reason: saved baseline insufficient: case, project setup or runner inputs differ' "${work}/task.out"
grep -Fqx 'verdict: not-comparable' "${work}/task.out"
grep -Fqx 'effort-difference: not computed: the pair is not-comparable' "${work}/task.out"
[[ ${original} == "$(shasum -a 256 "${work}/baseline.json")" ]]
