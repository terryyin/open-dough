#!/usr/bin/env bash
# Queued one-shot journey pieces for the publication native harness: observing
# the completed story's closure inside the one result commit, with its sibling
# untouched; git-publication-one-shot-result-verdict.mjs judges it. Sourced by
# git-publication-native-one-shot.sh. Its rejected cases' signals are declared
# beside git_publication_assess_one_shot in git-publication-native-one-shot.sh,
# the file a suite names to the counterexample helper.
# shellcheck disable=SC2034,SC2154,SC2312 # Shared fixture and assessor globals.

# How remote trunk at $2 holds the queued story's closure against base $1,
# given the planning paths $3 its commits touched (one per line).
git_publication_one_shot_observe_closure() {
  local base=$1 tip=$2 planning_paths=$3
  printf 'other-planning-paths: %s\n' "$(
    grep -Fxv -e .planning/PRODUCT-BACKLOG.md \
      -e "${git_publication_one_shot_seed}" -e "${git_publication_one_shot_plan}" \
      <<< "${planning_paths}" | paste -sd, - || true
  )"
  node "${source_dir}/Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-queued-observe.mjs" \
    "${source_dir}" "${git_publication_fixture_origin}" "${base}" "${tip}" \
    "${NATIVE_ONE_SHOT_IDENTITY}" "${git_publication_one_shot_sibling}" \
    "${git_publication_one_shot_seed}" "${git_publication_one_shot_plan}"
}
