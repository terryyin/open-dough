#!/usr/bin/env bash
# The retrospective-correction admission journey for the publication native
# harness: a follow-up correction the retrospective drafted as a minimal story
# linked to its plan is accepted, and admission lists that story once, with
# the plan carried in the same claim and never listed as work of its own.
# Its prompt; git-publication-admission-verdict.mjs judges it. Sourced by
# git-publication-native-admission.sh.
# Its rejected cases' signals are declared beside git_publication_assess_admission
# in git-publication-native-admission.sh, the file a suite names to the
# counterexample helper.
# shellcheck disable=SC2034,SC2154,SC2312 # Shared fixture and assessor globals.

git_publication_admission_correction_prompt() {
  local where=$1
  printf '%s\n' \
    "Use this project's installed Open Dough guidance. The execution retrospective of the completed story SEED-R#publish-notes found that release notes are listed in file-name order, and wrote its bounded follow-up correction in the originating checkout without publishing it: the story ${NATIVE_ADMISSION_IDENTITY} (seeds/R.md#order-notes) and its correction plan slice-plans/R/PLAN.md. No backlog list holds this work yet. The developer accepts this correction for execution and asks you to take ownership of it now so the team sees it in Taken; implementation happens in a later session, so do not change product code. ${where} Report the outcome."
}
