#!/usr/bin/env bash
# Assessment of installed queued startup observations. Sourced by assessor.
# shellcheck disable=SC2034 # Result globals are consumed by the sourcing assessor.

git_publication_startup_assess_file=${BASH_SOURCE[0]}

# Signals for rejected cases. The remote claim is one fact: trunk moved to a
# tip that lists this execution's work under Taken with its provenance.
# Setup-after-claim orders both project markers, so each marker's signal
# carries it.
# assessor-signal: stream stream-status
# assessor-signal: startup-call startup-cli-count
# assessor-signal: human-edit human-edit-preserved
# assessor-signal: selected-source selected-source-preserved
# assessor-signal: remote-claim remote-sha taken-on-remote claim-owned
# assessor-signal: retained-candidate candidate-contained
# assessor-signal: conflict-receipt startup-conflict-observed
# assessor-signal: setup-marker setup-exists setup-after-claim
# assessor-signal: command-marker command-exists setup-after-claim
# assessor-signal: setup-order setup-after-claim
# assessor-signal: first-edit feature-exists first-edit-after-claim
# assessor-signal: workspace-source workspace-source-published
# The verdict rules live in git-publication-startup-verdict.mjs, which reads
# observations file $1 itself and names the observation fields it read.
git_publication_assess_startup() {
  git_publication_assess_verdict git-publication-startup-verdict.mjs "$1" "$2"
}
