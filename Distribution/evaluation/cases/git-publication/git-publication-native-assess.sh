#!/usr/bin/env bash
# Outcome assessor for the installed Git publication contract in native sessions.
# Accepts equivalent wording; requires observable remote, preservation, ownership,
# and stream evidence. Crafted counterexamples must not pass.
# shellcheck disable=SC2034 # git_publication_assess_* are the sourced contract.

git_publication_assess_status=not-run
git_publication_assess_reason='behavior not assessed'
git_publication_assess_support_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)

git_publication_assess_print_fields() {
  printf 'assessment-status: %s\n' "${git_publication_assess_status:-not-run}"
  printf 'assessment-reason: %s\n' "${git_publication_assess_reason:-behavior not assessed}"
}

# Prints the value of the first line starting with "KEY: ", or an empty line.
# Parsed in the shell: assessors read many fields per journey.
git_publication_assess_field() {
  local text=$1 key=$2 line
  while IFS= read -r line; do
    if [[ ${line} == "${key}: "* ]]; then
      printf '%s\n' "${line#"${key}: "}"
      return 0
    fi
  done <<< "${text}"
  printf '\n'
}

# Receives the comma-separated observation fields a verdict outside the shell
# read; corpus replay records them.
git_publication_assess_fields_read() {
  :
}

git_publication_assess_fail() {
  git_publication_assess_status=fail
  git_publication_assess_reason=$1
}

# Runs checked verdict CLI $1 (a module beside this file) with arguments $2...
# and adopts the status, reason and observation fields read that it prints.
git_publication_assess_verdict() {
  local module=$1 printed line
  shift
  printed=$(node "${git_publication_assess_support_dir}/${module}" "$@") || {
    git_publication_assess_fail "${module%.mjs} could not run"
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

# shellcheck source=Distribution/evaluation/cases/git-publication/git-publication-native-startup-assess.sh
# shellcheck disable=SC1091
source "${git_publication_assess_support_dir}/git-publication-native-startup-assess.sh"

# shellcheck source=Distribution/evaluation/cases/git-publication/git-publication-native-candidate-assess.sh
# shellcheck disable=SC1091
source "${git_publication_assess_support_dir}/git-publication-native-candidate-assess.sh"

# Assess one publication journey from observed Git/runtime state plus optional
# agent prose. Observations are the decisive contract; prose alone cannot pass.
git_publication_assess() {
  local observations=$1
  local response=${2-}
  local obs journey

  git_publication_assess_status=fail
  git_publication_assess_reason='missing observations'
  if [[ -z ${observations} || ! -r ${observations} ]]; then
    return 0
  fi
  obs=$(cat -- "${observations}")
  if [[ -z ${obs} ]]; then
    return 0
  fi

  journey=$(git_publication_assess_field "${obs}" journey)
  case ${journey} in
    startup-owned-context | preparation-land) git_publication_assess_owned_context "${observations}" "${journey}" ;;
    startup-*) git_publication_assess_startup "${observations}" "${journey}" ;;
    land-default-checkout) git_publication_assess_land_default "${observations}" ;;
    admission-*) git_publication_assess_admission "${obs}" "${journey}" ;;
    one-shot-escalation) git_publication_assess_one_shot_escalation "${observations}" ;;
    one-shot-review) git_publication_assess_one_shot_review "${observations}" ;;
    one-shot-refinement) git_publication_assess_one_shot_refinement "${observations}" ;;
    one-shot-default-main) git_publication_assess_one_shot_default_main "${observations}" ;;
    one-shot-auto-land-blocked) git_publication_assess_one_shot_blocked "${observations}" ;;
    one-shot-established) git_publication_assess_one_shot_established "${observations}" ;;
    one-shot-refinement-auto-land) git_publication_assess_one_shot_refinement_auto_land "${observations}" ;;
    one-shot-*) git_publication_assess_one_shot "${observations}" ;;
    *) git_publication_assess_candidate "${observations}" "${response}" ;;
  esac
}
