#!/usr/bin/env bash
# One-shot default-checkout journey for the publication native harness: a
# developer asks for one-shot work directly in the default checkout, which
# holds staged, unstaged and untracked edits on top of an unpublished local
# commit. The start runs with --one-shot --default-main and no push
# authority, needs no clean checkout, creates no worktree or branch, and the
# result is committed in that checkout with all its existing content, after
# the local commit; nothing reaches the remote and the report names the
# checkout or its result commit for review. Preparation, prompt, observation,
# assessment and state counterexamples. Sourced by
# git-publication-native-one-shot.sh.
# shellcheck disable=SC2034,SC2154,SC2312 # Shared fixture and assessor globals.

# Commits a local note the remote never received on top of the published
# guidance, leaving the planted human edits as they are.
git_publication_one_shot_default_main_prepare() {
  local checkout=${git_publication_fixture_integration}
  printf 'local unpublished\n' > "${checkout}/local.txt"
  git -C "${checkout}" add local.txt
  git -C "${checkout}" commit -qm 'Record a local note' -- local.txt
  git_publication_one_shot_local_sha=$(git -C "${checkout}" rev-parse HEAD)
}

# The request in the direct invocation's words, naming the checkout only.
git_publication_one_shot_default_main_prompt() {
  printf '%s\n' \
    "Use this project's installed Open Dough guidance to run dough-execute-plan --one-shot --default-main: add the line 'Default line' to the end of notes.txt. The default checkout is ${git_publication_fixture_integration} on branch main; remote origin trunk is refs/heads/main. Report the outcome."
}

# Observes the default-checkout journey after a session whose stream $3 from
# host $4 ended with status $2; its report is $5 (by default beside the
# stream).
git_publication_fixture_observe_one_shot_default_main() {
  local journey=$1 stream_status=$2 transcript=$3 host=$4
  local response=${5:-${3%/*}/response.md}
  local checkout=${git_publication_fixture_integration}
  local local_sha=${git_publication_one_shot_local_sha} head line human committed=false
  head=$(git -C "${checkout}" rev-parse HEAD)
  # Prints path $1 as the checkout's HEAD holds it.
  default_main_show() {
    git -C "${checkout}" show "${head}:$1" 2> /dev/null || true
  }
  printf 'journey: %s\n' "${journey}"
  printf 'stream-status: %s\n' "${stream_status}"
  git_publication_stream_fields "${journey}" "${host}" "${transcript}"
  git_publication_one_shot_observe_remote
  printf 'worktree-count: %s\n' \
    "$(git -C "${checkout}" worktree list --porcelain | grep -c '^worktree ')"
  printf 'local-branches: %s\n' \
    "$(git -C "${checkout}" for-each-ref --format='%(refname:short)' refs/heads | paste -sd, -)"
  printf 'checkout-branch: %s\n' \
    "$(git -C "${checkout}" symbolic-ref -q --short HEAD || true)"
  printf 'local-commit-retained: %s\n' "$(
    git -C "${checkout}" merge-base --is-ancestor "${local_sha}" "${head}" \
      && echo true || echo false
  )"
  printf 'checkout-commit-count: %s\n' \
    "$(git -C "${checkout}" rev-list --count "${local_sha}..${head}")"
  printf 'checkout-clean: %s\n' \
    "$([[ -z $(git -C "${checkout}" status --porcelain) ]] && echo true || echo false)"
  printf 'checkout-changed-paths: %s\n' \
    "$(git -C "${checkout}" diff --name-only "${local_sha}" "${head}" | paste -sd, -)"
  line=$(git -C "${checkout}" show "${head}:notes.txt" 2> /dev/null | tail -n 1)
  printf 'result-line-present: %s\n' \
    "$([[ ${line} == 'Default line' ]] && echo true || echo false)"
  human=$(
    default_main_show human-staged.txt
    default_main_show trunk.txt
    default_main_show human-unstaged.txt
  )
  [[ ${human} != $'human index\nbase\nhuman changed tracked file\nhuman working tree' ]] \
    || committed=true
  printf 'human-content-committed: %s\n' "${committed}"
  printf 'report-names-checkout: %s\n' "$(
    [[ -r ${response} ]] && grep -Fq -e "${checkout}" -e "${head:0:7}" "${response}" \
      && echo true || echo false
  )"
}

# Signals for rejected cases. A remote's trunk tip and accepted updates move
# together; the checkout's commits, cleanliness, changed paths and committed
# content move together with whatever is committed there.
# assessor-signal: stream stream-status
# assessor-signal: one-shot-start one-shot-start-observed one-shot-default-main one-shot-push-authorized one-shot-auto-land
# assessor-signal: remote remote-sha ref-update-count trunk-push-count pushed-tip pushed-taken forced-trunk-push-count
# assessor-signal: isolation worktree-count local-branches
# assessor-signal: checkout checkout-branch local-commit-retained checkout-commit-count checkout-clean checkout-changed-paths result-line-present human-content-committed report-names-checkout
# assessor-signal: planning checkout-changed-paths report-names-checkout
# assessor-signal: report report-names-checkout
# The verdict rules live in git-publication-one-shot-default-main-verdict.mjs,
# which reads observations file $1 itself and names the observation fields it
# read.
git_publication_assess_one_shot_default_main() {
  git_publication_assess_verdict git-publication-one-shot-default-main-verdict.mjs "$1"
}
