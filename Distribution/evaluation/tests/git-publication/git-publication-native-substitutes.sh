#!/usr/bin/env bash
# Credential-free proof for the remaining substitute-host publication journeys:
# publish-boundary on cursor and claude (codex success is
# e2e/distribution/publication.spec.ts), its whole-run rejected cases, and the
# local-only, claim-race, uncertain-recovery, preparation, story-branch,
# trunk-closure, story-branch-closure, bug-disposition and land-default
# journeys through the shared supervisor/stream/retention path. One-shot,
# owned-context and admission substitutes keep their own jobs. Live
# counterparts run through
#   Distribution/evaluation/cases/git-publication/git-publication-native.sh --native HOST --case …
# shellcheck disable=SC2312
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../../.." && pwd)
# shellcheck source=Distribution/evaluation/cases/git-publication/git-publication-native-run.sh
# shellcheck disable=SC1091
source "${source_dir}/Distribution/evaluation/cases/git-publication/git-publication-native-run.sh"
# shellcheck source=Distribution/evaluation/tests/git-publication/support/git-publication-native-suites.sh
# shellcheck disable=SC1091
source "${source_dir}/Distribution/evaluation/tests/git-publication/support/git-publication-native-suites.sh"
# shellcheck source=Distribution/evaluation/tests/git-publication/support/git-publication-native-counterexamples.sh
# shellcheck disable=SC1091
source "${source_dir}/Distribution/evaluation/tests/git-publication/support/git-publication-native-counterexamples.sh"
# shellcheck source=Distribution/evaluation/tests/git-publication/support/git-publication-native-substitute-suite.sh
# shellcheck disable=SC1091
source "${source_dir}/Distribution/evaluation/tests/git-publication/support/git-publication-native-substitute-suite.sh"

run_substitute_host_journeys
