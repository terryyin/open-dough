#!/usr/bin/env bash
# Named checks run alone through the runner: only the chosen shell and
# `node --test` files start, under the runner's Git environment. A CI run of
# every check passes by its checks alone, however slow one of them is: only the
# safety deadlines fail a run for time. Relative paths resolve from the
# caller's directory. A path that is not a file, or not a check's kind, fails
# the run, naming it, before any check starts.
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
# shellcheck disable=SC1091
# shellcheck source=Distribution/tests/helpers/expect-in-log.bash
source "${source_dir}/Distribution/tests/helpers/expect-in-log.bash"
temporary_dir=$(mktemp -d)
trap 'rm -rf -- "${temporary_dir}"' EXIT
checks="${temporary_dir}/checks"
markers="${temporary_dir}/markers"
mkdir -p -- "${checks}/node" "${markers}"

# Each check leaves a marker, so the markers show exactly which checks ran.
# The chosen shell check also records the Git state it sees.
cat > "${checks}/chosen.sh" << CHECK
#!/usr/bin/env bash
set -euo pipefail
{
  printf 'global=%s\n' "\${GIT_CONFIG_GLOBAL:-unset}"
  printf 'maintenance.auto=%s\n' "\$(git config --get maintenance.auto || echo unset)"
} > '${markers}/chosen'
CHECK
# The unchosen shell check is the slowest job, so its duration is what a
# time ceiling on the full run would judge.
printf '#!/usr/bin/env bash\ntouch -- %q\nsleep 0.3\n' "${markers}/other" \
  > "${checks}/other.sh"
cat > "${checks}/node/chosen.test.mjs" << CHECK
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
test('chosen', () => writeFileSync('${markers}/node-chosen', ''));
CHECK
cat > "${checks}/node/other.test.mjs" << CHECK
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
test('other', () => writeFileSync('${markers}/node-other', ''));
CHECK
printf '%s\n' "${checks}/node/*.test.mjs" > "${checks}/node-test-files"

# Runs the runner over the checks with the given paths, logging to <name>.log,
# as CI runs it.
run_suite() {
  local name=$1
  shift
  suite_status=0
  CI=true OPEN_DOUGH_TEST_DIR="${checks}" "${BASH}" "${source_dir}/scripts/test.sh" "$@" \
    > "${temporary_dir}/${name}.log" 2>&1 || suite_status=$?
}

# Every check runs and the full CI run passes silently, slow check included.
run_suite full
if ((suite_status != 0)) || [[ -s ${temporary_dir}/full.log ]]; then
  printf 'FAIL: the full CI run exited %s or printed output:\n' "${suite_status}" >&2
  cat -- "${temporary_dir}/full.log" >&2
  exit 1
fi
for marker in chosen node-chosen other node-other; do
  if [[ ! -e ${markers}/${marker} ]]; then
    printf 'FAIL: the full run did not run the %s check.\n' "${marker}" >&2
    exit 1
  fi
done
rm -f -- "${markers}"/*

cd -- "${checks}"
run_suite chosen chosen.sh node/chosen.test.mjs
if ((suite_status != 0)) || [[ -s ${temporary_dir}/chosen.log ]]; then
  printf 'FAIL: the chosen run exited %s or printed output:\n' "${suite_status}" >&2
  cat -- "${temporary_dir}/chosen.log" >&2
  exit 1
fi
if [[ ! -e ${markers}/chosen || ! -e ${markers}/node-chosen ]] \
  || [[ -e ${markers}/other || -e ${markers}/node-other ]]; then
  printf 'FAIL: the chosen run did not run exactly the chosen checks; markers:\n' >&2
  ls -- "${markers}" >&2
  exit 1
fi
expect_in_log "${markers}/chosen" -x -F -- 'global=/dev/null'
expect_in_log "${markers}/chosen" -x -F -- 'maintenance.auto=false'

for bad in "${checks}/absent.sh" "${checks}/node-test-files"; do
  rm -f -- "${markers}"/*
  run_suite bad "${checks}/chosen.sh" "${bad}"
  if ((suite_status != 1)); then
    printf 'FAIL: a run naming %s exited %s, not 1.\n' "${bad}" "${suite_status}" >&2
    cat -- "${temporary_dir}/bad.log" >&2
    exit 1
  fi
  expect_in_log "${temporary_dir}/bad.log" -F -- "FAIL: ${bad} is "
  expect_in_log "${temporary_dir}/bad.log" -F -- 'no check was run'
  started=("${markers}"/*)
  if [[ -e ${started[0]} ]]; then
    printf 'FAIL: a run naming %s started a check.\n' "${bad}" >&2
    exit 1
  fi
done

# A misplaced check fails discovery before it can be run or silently omitted.
suite="${temporary_dir}/suite"
mkdir -p -- "${suite}/Distribution/tests"
for misplaced in stray.sh stray.test.mjs; do
  touch -- "${suite}/Distribution/tests/${misplaced}"
  if (
    cd -- "${suite}" || exit
    OPEN_DOUGH_TEST_DIR=Distribution/tests "${BASH}" "${source_dir}/scripts/test-jobs.sh"
  ) > "${temporary_dir}/misplaced.log" 2>&1; then
    printf 'FAIL: discovery accepted the root-level check %s.\n' "${misplaced}" >&2
    exit 1
  fi
  expect_in_log "${temporary_dir}/misplaced.log" -F -- "Distribution/tests/${misplaced} belongs in a feature group"
  rm -- "${suite}/Distribution/tests/${misplaced}"
done

# Automatic discovery schedules each aggregate's work once, through its
# directly discovered jobs: the one-shot journey groups and the MakeMe harness
# files. An explicit aggregate selection still names just that aggregate.
# Across all CI shares the same direct jobs occur once and no aggregate
# duplicates them.
cd -- "${source_dir}"
OPEN_DOUGH_TEST_DIR=Distribution/tests "${BASH}" scripts/test-jobs.sh > "${temporary_dir}/all.jobs"
for group in distribution-shell distribution-node; do
  OPEN_DOUGH_TEST_DIR=Distribution/tests OPEN_DOUGH_TEST_GROUP=${group} \
    "${BASH}" scripts/test-jobs.sh > "${temporary_dir}/${group}.jobs"
done
for aggregate in git-publication/git-publication-native-one-shot makeme/makeme-native-use; do
  OPEN_DOUGH_TEST_DIR=Distribution/tests "${BASH}" scripts/test-jobs.sh "Distribution/evaluation/tests/${aggregate}.sh" \
    > "${temporary_dir}/${aggregate##*/}.jobs"
done
node --input-type=module - "${temporary_dir}" << 'JS'
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const directory = process.argv[2];
const jobs = (name) => readFileSync(`${directory}/${name}.jobs`, 'utf8')
  .split('\0').filter(Boolean);
const shellJobs = jobs('distribution-shell');
const nodeJobs = jobs('distribution-node');
const splitJobs = [...shellJobs, ...nodeJobs];
assert.ok(shellJobs.every((job) => job.startsWith('shell\t')));
assert.ok(nodeJobs.every((job) => job.startsWith('node\t')));
assert.deepEqual(splitJobs.sort(), jobs('all').sort());
const directJobs = {
  'git-publication/git-publication-native-one-shot': [
    'shell\tDistribution/evaluation/tests/git-publication/git-publication-native-one-shot-results.sh',
    'shell\tDistribution/evaluation/tests/git-publication/git-publication-native-one-shot-reviews.sh',
    'shell\tDistribution/evaluation/tests/git-publication/git-publication-native-one-shot-workspaces.sh'],
  'makeme/makeme-native-use': [
    'node\tDistribution/evaluation/tests/makeme/makeme-native-harness.test.mjs',
    'node\tDistribution/evaluation/tests/makeme/makeme-native-refactor-harness.test.mjs'],
};
for (const [path, direct] of Object.entries(directJobs)) {
  const aggregate = `shell\tDistribution/evaluation/tests/${path}.sh`;
  for (const listedJobs of [jobs('all'), splitJobs]) {
    const expectCount = (job, expected) => assert.equal(
      listedJobs.filter((listed) => listed === job).length, expected,
      `occurrences of ${job} in the listing`);
    expectCount(aggregate, 0);
    for (const job of direct) expectCount(job, 1);
  }
  assert.deepEqual(jobs(path.split('/').at(-1)), [aggregate]);
}
JS
