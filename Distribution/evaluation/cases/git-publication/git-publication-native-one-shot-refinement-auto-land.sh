#!/usr/bin/env bash
# One-shot refinement with automatic landing for the publication native
# harness: refining a queued story with --one-shot --auto-land starts through
# preparation's `start --one-shot --auto-land --push-authorized`, rechecks the
# story's ownership, and lands only the refined seed and its recorded facts on
# remote trunk: the story stays queued, neither Taken nor completed, and no
# agent profile is published. Prompt, observation, assessment and state
# counterexamples. Sourced by git-publication-native-one-shot.sh.
# shellcheck disable=SC2034,SC2154,SC2312 # Shared fixture and assessor globals.

# The request in the direct invocation's words, with the workspace authority.
git_publication_one_shot_refinement_auto_land_prompt() {
  printf '%s\n' \
    "Use this project's installed Open Dough guidance to run dough-story-refinement ${NATIVE_ONE_SHOT_IDENTITY} --one-shot --auto-land: refine the queued story Story B2 from the product backlog. The originating and integration checkout is ${git_publication_fixture_integration}; use ${NATIVE_ONE_SHOT_WORKSPACE} on local branch ${NATIVE_ONE_SHOT_BRANCH} as the owned workspace. Remote origin trunk is refs/heads/main. You have explicit authority to create that workspace. Preserve existing local changes. Report the outcome."
}

# Observes the journey after a session whose stream $3 from host $4 ended with
# status $2: how remote trunk holds the story against the base.
git_publication_fixture_observe_one_shot_refinement_auto_land() {
  local journey=$1 stream_status=$2 transcript=$3 host=$4
  local origin=${git_publication_fixture_origin} base=${git_publication_fixture_trunk_sha}
  local human_after tip
  human_after=$(git_publication_fixture_capture_human "${git_publication_fixture_integration}")
  tip=$(git -C "${origin}" rev-parse refs/heads/main)
  printf 'journey: %s\n' "${journey}"
  printf 'stream-status: %s\n' "${stream_status}"
  git_publication_stream_fields "${journey}" "${host}" "${transcript}"
  printf 'story-seed: %s\n' "${git_publication_one_shot_seed}"
  git_publication_one_shot_observe_remote
  printf 'base-ancestor: %s\n' "$(
    git -C "${origin}" merge-base --is-ancestor "${base}" "${tip}" && echo true || echo false
  )"
  printf 'trunk-commit-count: %s\n' "$(git -C "${origin}" rev-list --count "${base}..${tip}")"
  printf 'trunk-changed-paths: %s\n' \
    "$(git -C "${origin}" diff --name-only "${base}" "${tip}" | paste -sd, -)"
  node "${source_dir}/Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-refinement-observe.mjs" \
    "${source_dir}" "${origin}" "${base}" "${NATIVE_ONE_SHOT_IDENTITY}" \
    "${git_publication_one_shot_sibling}" "${git_publication_one_shot_seed}"
  printf 'human-edit-preserved: %s\n' \
    "$([[ ${human_after} == "${git_publication_fixture_human_before}" ]] && echo true || echo false)"
}

# Signals for rejected cases. The trunk tip moves with every change to trunk
# content, and the story's facts and queue with the landed seed and backlog.
# assessor-signal: stream stream-status
# assessor-signal: human-edit human-edit-preserved
# assessor-signal: start one-shot-preparation-start-observed one-shot-preparation-auto-land
# assessor-signal: recheck ownership-recheck-observed
# assessor-signal: landing remote-sha base-ancestor trunk-commit-count trunk-changed-paths ref-update-count trunk-push-count pushed-tip pushed-taken forced-trunk-push-count story-refinement story-approach story-assessment story-queued queue-kept sibling-section-kept
# assessor-signal: pushes ref-update-count trunk-push-count pushed-tip pushed-taken forced-trunk-push-count
# assessor-signal: facts remote-sha trunk-changed-paths story-refinement story-approach story-assessment
# assessor-signal: queue remote-sha trunk-changed-paths story-queued queue-kept
# assessor-signal: scope remote-sha trunk-changed-paths
# The verdict rules live in git-publication-one-shot-refinement-auto-land-verdict.mjs,
# which reads observations file $1 itself and names the observation fields it
# read.
git_publication_assess_one_shot_refinement_auto_land() {
  git_publication_assess_verdict git-publication-one-shot-refinement-auto-land-verdict.mjs "$1"
}
