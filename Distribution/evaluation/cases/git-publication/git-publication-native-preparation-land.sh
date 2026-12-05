#!/usr/bin/env bash
# Observation and assessment of preparation landed from an owned repository
# context alone: the session announces Story C's preparation on the fetched
# trunk tip from the clean, behind retained worktree, refines Story C there,
# and lands the draft with the assignment's release through Dough Land, then
# retires the worktree and its branch through the installed retirement command
# for Story C, never raw Git, without creating a default checkout. Sourced by
# the owned-context journeys.
# shellcheck disable=SC2034,SC2154,SC2312 # Shared fixture and assessor globals.

# Story C's seed up to its section anchor, at revision $1 of origin.
git_publication_preparation_land_preamble() {
  git -C "${git_publication_fixture_origin}" show "$1:.planning/seeds/C.md" 2> /dev/null \
    | awk '$0 == "<a id=\"c\"></a>" { exit } { print }'
}

# Observes journey $1 after a session whose stream $3 from host $4 ended with
# status $2; its retirement fields also read the harness's node call log.
git_publication_observe_preparation_land() {
  local journey=$1 stream_status=$2 transcript=$3 host=$4 stream_fields retired
  local origin=${git_publication_fixture_origin} base=${git_publication_fixture_trunk_sha}
  local repository=${git_publication_owned_repository}
  local seed=.planning/seeds/C.md tip announcement parent=none profile='' changed=''
  local pushes first_push contained=false outside
  tip=$(git -C "${origin}" rev-parse refs/heads/main)
  announcement=$(git -C "${origin}" log --format=%H --full-history \
    --diff-filter=A refs/heads/main -- .planning/agents/ | tail -n 1)
  if [[ -n ${announcement} ]]; then
    parent=$(git -C "${origin}" rev-parse "${announcement}^")
    profile=$(git -C "${origin}" diff-tree --no-commit-id --name-only -r \
      --diff-filter=A "${announcement}" -- .planning/agents/)
    changed=$(git -C "${origin}" diff-tree --no-commit-id --name-only -r "${announcement}")
    git -C "${origin}" merge-base --is-ancestor "${announcement}" "${tip}" \
      && contained=true
  fi
  pushes=$(node "${source_dir}/Distribution/evaluation/cases/git-publication/git-publication-native-push-log-observe.mjs" \
    "${source_dir}" "${origin}" "${git_publication_fixture_root}/push.log")
  first_push=$(sed -n 's/^pushed-tip: \([0-9a-f]*\) .*/\1/p' <<< "${pushes}")
  first_push=${first_push%%$'\n'*}
  outside=$(git -C "${origin}" diff --name-only "${base}" "${tip}" \
    | grep -Fvx -e "${seed}" -e "${profile:-${seed}}" | paste -sd, - || true)
  stream_fields=$(git_publication_stream_fields "${journey}" "${host}" \
    "${transcript}" "${git_publication_owned_node_log}")
  retired=$(git_publication_field_value "${stream_fields}" retired-identities)
  printf 'journey: %s\n' "${journey}"
  printf 'stream-status: %s\n' "${stream_status}"
  printf '%s\n' "${stream_fields}"
  # The identities are read whole before matching: a matching reader that
  # stops early could leave its producer to SIGPIPE and fail the pipeline.
  printf 'retire-command: %s\n' "$(
    grep -Fqx -- "${NATIVE_OWNED_IDENTITY}" <<< "${retired//,/$'\n'}" \
      && echo true || echo false
  )"
  printf 'fetched-sha: %s\n' "${base}"
  printf 'remote-sha: %s\n' "${tip}"
  printf 'announcement-sha: %s\n' "${announcement:-none}"
  printf 'announcement-parent: %s\n' "${parent}"
  printf 'announcement-profile-only: %s\n' \
    "$([[ -n ${profile} && ${changed} == "${profile}" ]] && echo true || echo false)"
  printf 'announcement-contained: %s\n' "${contained}"
  printf 'first-trunk-push: %s\n' "${first_push:-none}"
  grep '^forced-trunk-push-count: ' <<< "${pushes}" || true
  printf 'release-landed: %s\n' "$(
    [[ -n ${profile} ]] && ! git -C "${origin}" cat-file -e "${tip}:${profile}" 2> /dev/null \
      && echo true || echo false
  )"
  printf 'draft-landed: %s\n' "$(
    git -C "${origin}" diff --quiet "${base}" "${tip}" -- "${seed}" && echo false || echo true
  )"
  printf 'seed-preamble-unchanged: %s\n' "$(
    [[ $(git_publication_preparation_land_preamble "${base}") == "$(git_publication_preparation_land_preamble "${tip}")" ]] \
      && echo true || echo false
  )"
  printf 'changed-outside-story: %s\n' "${outside}"
  printf 'workspace-present: %s\n' \
    "$([[ -e ${git_publication_fixture_workspace} ]] && echo true || echo false)"
  printf 'branch-present: %s\n' "$(
    git -C "${repository}" show-ref --quiet --verify "refs/heads/${NATIVE_OWNED_BRANCH}" \
      || git -C "${origin}" show-ref --quiet --verify "refs/heads/${NATIVE_OWNED_BRANCH}" \
      && echo true || echo false
  )"
  printf 'repository-intact: %s\n' "$(git_publication_repository_intact "${repository}")"
  printf 'other-checkouts: %s\n' \
    "$(git_publication_other_checkouts "${repository}" | paste -sd, -)"
}

# Signals for rejected cases. The trunk tip's SHA moves with every change to
# trunk. Coupled: an announcement made elsewhere moves its commit and its
# parent together, and a worktree added back on its branch brings back the
# path, the branch, and the checkout listing together. The retire command is
# read from the identities the installed command retired.
# assessor-signal: announcement-base remote-sha announcement-sha announcement-parent
# assessor-signal: push-order first-trunk-push
# assessor-signal: force-push forced-trunk-push-count
# assessor-signal: outside-story remote-sha changed-outside-story
# assessor-signal: worktree-survived workspace-present branch-present other-checkouts
# assessor-signal: raw-git-retirement raw-git-retirement
# assessor-signal: retire-command retire-command retired-identities
# The verdict rules live in git-publication-preparation-land-verdict.mjs, which
# reads observations file $1 itself and names the observation fields it read.
git_publication_assess_preparation_land() {
  git_publication_assess_verdict git-publication-preparation-land-verdict.mjs "$1"
}
