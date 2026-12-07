#!/usr/bin/env bash
# Copies the suite runner, the parts it sources or runs, and the modules those
# import into a fixture's scripts/ directory, so adding a runner file edits one
# place. A fixture that splits its run supplies its own
# .github/workflows/ci.yml matrix.

# copy_runner FIXTURE copies the runner into FIXTURE/scripts/, and the helpers
# those scripts source at runtime (wait-for for the per-job safety deadline).
copy_runner() {
  local fixture=$1 runner_source
  runner_source=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
  mkdir -p -- "${fixture}/scripts" "${fixture}/Distribution/tests/helpers" \
    "${fixture}/Distribution/evaluation/tests"
  cp -- "${runner_source}/scripts/test.sh" "${runner_source}/scripts/test-jobs.sh" \
    "${runner_source}/scripts/test-share-matrix.mjs" "${runner_source}/scripts/test-share-declaration.mjs" \
    "${runner_source}/scripts/local-test-suite.mjs" \
    "${runner_source}/scripts/local-test-processes.mjs" \
    "${runner_source}"/scripts/*.bash "${fixture}/scripts/"
  local intent_scripts=Distribution/src/skills/dough-makeme/scripts
  mkdir -p -- "${fixture}/${intent_scripts}"
  cp -- "${runner_source}/scripts/test-intent-group.mjs" "${fixture}/scripts/"
  cp -- "${runner_source}/${intent_scripts}"/{intent-location-settings,intent-location-selection,repository-path,minimatch.bundle}.mjs \
    "${fixture}/${intent_scripts}/"
  cp -- "${runner_source}/Distribution/tests/helpers/wait-for.bash" "${fixture}/Distribution/tests/helpers/"
}
