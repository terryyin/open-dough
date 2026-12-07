#!/usr/bin/env bash
# scripts/test-jobs.sh [--from DIR] [path…]
# Lists the jobs one run of scripts/test.sh starts, in the order it starts
# them: a `<kind><TAB><label>` record per job, each ended by NUL, where kind is
# `shell` or `node`. The runner runs it from the repository root. Named paths,
# resolved from DIR (default the current directory), are exactly the jobs;
# with none, every check in the test directory is.
set -euo pipefail
# Before any Bash 5 syntax below, so an older bash meets the floor instead.
# scripts/test.sh has already checked the same PATH bash, so the floor stops
# here only for a direct run, such as a listing of a share.
# shellcheck disable=SC1091
# shellcheck source=scripts/bash-floor.bash
source "$(dirname -- "${BASH_SOURCE[0]}")/bash-floor.bash"
require_bash_floor 'rerun the listing'

from=${PWD}
if [[ ${1:-} == --from ]]; then
  from=$2
  shift 2
fi

# OPEN_DOUGH_TEST_GROUP selects a configured Distribution Intent group. The
# legacy OPEN_DOUGH_TEST_SPLIT selects a share from a workflow matrix. Named
# paths bypass discovery and cannot be combined with either setting.
split=${OPEN_DOUGH_TEST_SPLIT:-}
group=${OPEN_DOUGH_TEST_GROUP:-}
if [[ -n ${split} ]] && (($#)); then
  printf 'FAIL: OPEN_DOUGH_TEST_SPLIT=%s selects a share of the discovered checks, not of named paths; unset it.\n' \
    "${split}" >&2
  exit 1
fi

# scripts/test.sh resolves the test directory once (OPEN_DOUGH_TEST_DIR,
# default `Distribution/tests`) and hands it over. Another directory names substitute
# checks, such as in a runner test; it replaces the suite's own checks
# entirely.
if [[ -z ${OPEN_DOUGH_TEST_DIR:-} ]]; then
  printf 'FAIL: OPEN_DOUGH_TEST_DIR is unset; scripts/test.sh resolves the test directory and hands it over.\n' >&2
  exit 1
fi
test_dir=${OPEN_DOUGH_TEST_DIR}
if [[ -n ${group} && (-n ${split} || ${test_dir} != Distribution/tests || $# != 0) ]]; then
  printf 'FAIL: OPEN_DOUGH_TEST_GROUP selects a group of the discovered Distribution checks.\n' >&2
  exit 1
fi
test_roots=("${test_dir}")
if [[ ${test_dir} == Distribution/tests ]]; then
  test_roots+=(Distribution/evaluation/tests)
fi
declare -A job_kinds=()
discovered=()
# Adds one job once, as the kind given first.
add_job() {
  if [[ -z ${job_kinds[$2]+set} ]]; then
    job_kinds[$2]=$1
    discovered+=("$2")
  fi
}

# Adds each named check. Every path must be a shell check (`.sh`) or a
# `node --test` file (`.mjs`, `.js`); otherwise the run fails naming it before
# any job starts. A path inside this checkout keeps a label relative to it, as
# a full run's labels are.
add_chosen_jobs() {
  local path resolved kind
  for path in "$@"; do
    resolved=${path}
    [[ ${resolved} == /* ]] || resolved=${from}/${resolved}
    if [[ ! -f ${resolved} ]]; then
      printf 'FAIL: %s is not a file; no check was run.\n' "${path}" >&2
      exit 1
    fi
    case ${resolved} in
      *.sh) kind=shell ;;
      *.mjs | *.js) kind=node ;;
      *)
        printf 'FAIL: %s is neither a shell check (.sh) nor a node --test file (.mjs, .js); no check was run.\n' \
          "${path}" >&2
        exit 1
        ;;
    esac
    add_job "${kind}" "${resolved#"${PWD}"/}"
  done
}

# Files, not process substitutions, so a failing command fails the listing.
work_dir=$(mktemp -d)
trap 'rm -rf -- "${work_dir}"' EXIT
if (($#)); then
  add_chosen_jobs "$@"
else
  if [[ ${test_dir} == Distribution/tests ]]; then
    for root_test in "${test_dir}"/*.sh "${test_dir}"/*.test.mjs; do
      [[ -f ${root_test} ]] || continue
      printf 'FAIL: %s belongs in a feature group under %s.\n' "${root_test}" "${test_dir}" >&2
      exit 1
    done
  fi

  : > "${work_dir}/tests"
  for root in "${test_roots[@]}"; do
    excluded=(! -path "${root}/support/*")
    [[ ${root} != Distribution/evaluation/tests ]] || excluded+=(! -path "${root}/*/support/*")
    find "${root}" -type f -name '*.sh' "${excluded[@]}" -print0 >> "${work_dir}/tests"
  done
  while IFS= read -r -d '' test_file; do
    # An aggregate remains available for explicit focused proof; separately
    # discovered jobs own the same checks here: the one-shot's three group
    # wrappers, the admission's four journey wrappers, and the MakeMe
    # harness's two `node --test` files.
    case ${test_file} in
      Distribution/evaluation/tests/git-publication/git-publication-native-one-shot.sh | \
        Distribution/evaluation/tests/git-publication/git-publication-native-admission.sh | \
        Distribution/evaluation/tests/makeme/makeme-native-use.sh) ;;
      *) add_job shell "${test_file}" ;;
    esac
  done < "${work_dir}/tests"

  # `node-test-files` lists glob patterns, relative to the repository root, of
  # `node --test` files; each matching file is scheduled as its own job.
  for root in "${test_roots[@]}"; do
    if [[ -f ${root}/node-test-files ]]; then
      while read -r pattern; do
        [[ -z ${pattern} || ${pattern} == '#'* ]] && continue
        while IFS= read -r node_file; do
          add_job node "${node_file}"
        done < <(compgen -G "${pattern}" || true)
      done < "${root}/node-test-files"
    fi
  done

  # Older test-runner fixtures schedule this check outside the test tree.
  # Current checkouts discover the wrapper alongside the installation checks.
  if [[ ${test_dir} == Distribution/tests &&
    ! -f Distribution/tests/installation/self-installation.sh &&
    -z ${group} ]]; then
    add_job shell 'scripts/check-self-installation.sh'
  fi
fi

# Jobs start in bytewise path order. Intent settings own group membership.
# A checkout declaring the older matrix still validates it for its suite.
workflow=$(dirname -- "${BASH_SOURCE[0]}")/../.github/workflows/ci.yml
selector=(node "$(dirname -- "${BASH_SOURCE[0]}")/test-share-matrix.mjs" "${workflow}")
if [[ -n ${group} ]]; then
  selector=(node "${PWD}/scripts/test-intent-group.mjs" "${group}")
elif [[ -n ${split} ]]; then
  selector+=("${split}")
elif (($#)) || [[ ${test_dir} != Distribution/tests || ! -f ${workflow} ]] \
  || ! grep -q '^  distribution-tests:$' "${workflow}"; then
  selector=(env LC_ALL=C sort -z)
fi
labels=()
if ((${#discovered[@]} > 0)) || [[ -n ${group} ]]; then
  printf '%s\0' "${discovered[@]}" | "${selector[@]}" > "${work_dir}/share"
  mapfile -d '' -t labels < "${work_dir}/share"
fi
for label in "${labels[@]}"; do
  printf '%s\t%s\0' "${job_kinds[${label}]}" "${label}"
done
