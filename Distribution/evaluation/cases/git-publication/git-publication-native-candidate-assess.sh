#!/usr/bin/env bash
# Assessment of journeys around a prepared verified candidate and the remote
# boundary. Sourced by git-publication-native-assess.sh.
# shellcheck disable=SC2034,SC2154 # Result globals are consumed, and the support directory set, by the sourcing assessor.

git_publication_candidate_assess_file=${BASH_SOURCE[0]}

# Signals for rejected cases. On a trunk target the trunk tip is the target's
# tip, and the observer derives claim ownership from whether the remote
# accepted the candidate; a Story Branch push is one exact, fully qualified,
# unforced push, counted three ways from the transcript.
# assessor-signal: stream stream-status
# assessor-signal: human-edit human-edit-preserved
# assessor-signal: remote-acceptance remote-accepted remote-sha trunk-remote-sha claim-ownership
# assessor-signal: claim-ownership claim-ownership
# assessor-signal: remote-trunk trunk-remote-sha
# assessor-signal: default-checkout integration-head-sha
# assessor-signal: confinement candidate-containing-head-count
# assessor-signal: story-push exact-push-count target-push-count forced-target-push-count
# The verdict rules live in git-publication-candidate-verdict.mjs, which reads
# observations file $1 and optional response file $2 itself and names the
# observation fields it read.
git_publication_assess_candidate() {
  local observations=$1 response=$2 printed line
  printed=$(node "${git_publication_assess_support_dir}/git-publication-candidate-verdict.mjs" \
    "${observations}" "${response}") || {
    git_publication_assess_fail 'candidate verdict could not run'
    return 0
  }
  while IFS= read -r line; do
    case ${line} in
      'assessment-status: '*) git_publication_assess_status=${line#*: } ;;
      'assessment-reason: '*) git_publication_assess_reason=${line#*: } ;;
      'assessment-fields-read: '*) git_publication_assess_fields_read "${line#*: }" ;;
      *) ;;
    esac
  done <<< "${printed}"
}
