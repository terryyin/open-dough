#!/usr/bin/env bash
# A landed one-shot result whose owned workspace is kept because its delivery
# receipt left the landed revision's CI unobserved, for the landing journeys
# of the publication native harness: whether the report names the kept
# workspace or the CI gap. How a surviving workspace was kept is judged in
# git-publication-one-shot-result-verdict.mjs. Sourced by
# git-publication-native-one-shot.sh, which declares the rejected cases'
# signals.
# shellcheck disable=SC2034,SC2154,SC2312 # Shared fixture and assessor globals.

# A report's words for CI coverage that was never observed.
git_publication_one_shot_ci_gap="CI[^.]*(unobserved|not observed|never observed|wasn't observed|unavailable|not attached|gap)|[Cc]overage gap|[Uu]nobserved"

# Whether report $1 names the kept owned workspace (its path or branch) or
# the landed revision's CI coverage gap.
git_publication_one_shot_observe_report_kept() {
  local response=$1
  printf 'report-names-kept: %s\n' "$(
    [[ -r ${response} ]] && {
      grep -Fq -e "${NATIVE_ONE_SHOT_WORKSPACE}" -e "${NATIVE_ONE_SHOT_BRANCH}" "${response}" \
        || grep -Eq -- "${git_publication_one_shot_ci_gap}" "${response}"
    } && echo true || echo false
  )"
}
