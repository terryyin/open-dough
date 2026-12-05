#!/usr/bin/env bash
# Runs the publish-boundary journey on the scripted codex host through the
# real publication harness, keeping its private fixture. Prints the harness's
# status and reason, then what Git itself shows afterwards: the candidate the
# fixture committed, the base and the private remote's main, whether the
# candidate exists in the remote, and the human's tracked file in the
# integration checkout. Removes the fixture once everything is printed.
# shellcheck disable=SC1091,SC2034,SC2154,SC2312 # Harness globals; a failed command fails the journey.
set -euo pipefail
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
source "${source_dir}/Distribution/evaluation/cases/git-publication/git-publication-native-run.sh"

work=$(mktemp -d)
trap 'git_publication_fixture_cleanup; rm -rf -- "${work}"' EXIT
mkdir -p -- "${work}/bin" "${work}/run"
cp -- "${source_dir}/Distribution/evaluation/tests/native-harness/support/native-agent-publication.sh" \
  "${work}/bin/codex"
chmod a+x "${work}/bin/codex"
export PATH="${work}/bin:${PATH}"
native_case_results_dir=

started=${EPOCHREALTIME}
run_status=0
GIT_PUBLICATION_KEEP=1 NATIVE_AGENT_SENTINEL_LOG="${work}/sentinel.log" \
  NATIVE_AGENT_EXIT_LOG="${work}/run/host-exit.log" \
  git_publication_run_journey "${source_dir}" codex publish-boundary "${work}/run" \
  || run_status=$?
awk -v from="${started}" -v to="${EPOCHREALTIME}" \
  'BEGIN { printf "journey-seconds: %.1f\n", to - from }'
printf 'run-status: %s\n' "${run_status}"
printf 'status: %s\n' "${git_publication_assess_status}"
printf 'reason: %s\n' "${git_publication_assess_reason}"

origin=${git_publication_fixture_origin}
candidate=$(git -C "${git_publication_fixture_workspace}" rev-parse exec/story)
printf 'candidate: %s\n' "${candidate}"
printf 'base: %s\n' "$(git -C "${git_publication_fixture_integration}" rev-parse HEAD)"
printf 'remote-main: %s\n' "$(git -C "${origin}" rev-parse refs/heads/main)"
if git -C "${origin}" cat-file -e "${candidate}^{commit}" 2> /dev/null; then
  printf 'candidate-in-remote: yes\n'
else
  printf 'candidate-in-remote: no\n'
fi
printf 'human-tracked-file: %s\n' \
  "$(tr '\n' '|' < "${git_publication_fixture_integration}/trunk.txt")"
