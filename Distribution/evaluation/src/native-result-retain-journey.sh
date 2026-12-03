#!/usr/bin/env bash
# Retain combined delivery/updated-use stages as one unreviewed attempt.
# Sourced by the selected journey helper after native-result-retain.sh.
# shellcheck disable=SC2034,SC2154 # Journey globals are assigned for sourced helpers.
# shellcheck disable=SC2312 # pipefail covers prompt hashes.

native_result_journey_runtime_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=Distribution/evaluation/src/native-journey-state.sh
# shellcheck disable=SC1091
source "${native_result_journey_runtime_dir}/native-journey-state.sh"
# shellcheck source=Distribution/evaluation/src/native-import-closure.sh
# shellcheck disable=SC1091
source "${native_result_journey_runtime_dir}/native-import-closure.sh"

native_result_journey_execution_fields() {
  native_result_execution_status_fields
  native_journey_state_print_fields
}

native_result_finalize_journey() {
  local record_file

  if [[ -z ${native_case_results_dir} ]]; then
    return 0
  fi

  native_result_allocate_attempt \
    "${native_case_results_dir}" "${native_case_host}" "${native_case_id}"

  native_result_copy_if_present "${update_transcript}" update-events.jsonl
  native_result_copy_if_present "${update_output}" update-response.md
  native_result_copy_if_present "${update_stderr}" update-stderr.log
  native_result_copy_if_present "${use_transcript}" use-events.jsonl
  native_result_copy_if_present "${use_output}" use-response.md
  native_result_copy_if_present "${use_stderr}" use-stderr.log
  native_result_write_if_set update-before-snapshot.txt \
    "${delivery_update_before+1}" "${delivery_update_before-}"
  native_result_write_if_set update-after-snapshot.txt \
    "${delivery_update_after+1}" "${delivery_update_after-}"
  native_result_write_if_set use-before-snapshot.txt \
    "${delivery_use_before:+1}" "${delivery_use_before-}"
  native_result_write_if_set use-after-snapshot.txt \
    "${delivery_use_after:+1}" "${delivery_use_after-}"
  native_result_write_if_set source-before-snapshot.txt \
    "${delivery_source_before+1}" "${delivery_source_before-}"
  native_result_write_if_set source-after-snapshot.txt \
    "${delivery_source_after+1}" "${delivery_source_after-}"
  native_result_write_text observations.txt "$(delivery_build_journey_observations)"

  record_file="${native_result_attempt_dir}/record"
  {
    printf 'host: %s\n' "${native_case_host}"
    printf 'case: %s\n' "${native_case_id}"
    printf 'origin: fresh\n'
    native_result_journey_execution_fields
    native_result_print_tool_identity
    printf 'fixture-tag: v%s\n' "${delivery_update_version}"
    printf 'fixture-commit: %s\n' "${delivery_source_revision:-unknown}"
    printf 'baseline-tag: v%s\n' "${delivery_baseline_version}"
    printf 'baseline-commit: %s\n' "${delivery_baseline_revision:-unknown}"
    printf 'update-prompt-identity: %s\n' \
      "$(printf '%s' "${update_prompt}" | shasum -a 256 | cut -d ' ' -f 1)"
    printf 'use-prompt-identity: %s\n' \
      "$(printf '%s' "${use_prompt}" | shasum -a 256 | cut -d ' ' -f 1)"
    printf 'helper-identity: Distribution/evaluation/cases/adr-awareness/dough-adr-awareness-updated-use.sh\n'
    native_result_print_adapter_identity
    printf 'fixture-identity: Distribution/evaluation/cases/adr-awareness/fixtures/alternate-layout\n'
    printf 'assessor-identity: Distribution/evaluation/src/native-journey-state.sh\n'
    printf 'artifact-update-events: update-events.jsonl\n'
    printf 'artifact-update-response: update-response.md\n'
    printf 'artifact-update-stderr: update-stderr.log\n'
    printf 'artifact-use-events: use-events.jsonl\n'
    printf 'artifact-use-response: use-response.md\n'
    printf 'artifact-use-stderr: use-stderr.log\n'
    printf 'artifact-observations: observations.txt\n'
    native_result_journey_input_hash_lines
  } > "${record_file}"
}

native_result_journey_input_hash_lines() {
  native_result_input_hash_lines \
    "Distribution/evaluation/cases/adr-awareness/dough-adr-awareness-${native_case_host}-delivery-to-use.sh" \
    Distribution/evaluation/cases/adr-awareness/dough-adr-awareness-delivery-to-use.sh \
    Distribution/evaluation/cases/adr-awareness/dough-adr-awareness-updated-use.sh \
    Distribution/evaluation/src/native-result-retain.sh \
    Distribution/evaluation/src/native-result-identity.sh \
    Distribution/evaluation/src/native-result-retain-journey.sh \
    Distribution/evaluation/src/native-import-closure.sh \
    Distribution/evaluation/src/native-import-closure.mjs \
    Distribution/evaluation/src/module-references.mjs \
    Distribution/evaluation/src/native-journey-state.sh \
    Distribution/evaluation/cases/adr-awareness/native-adr-behavior.sh
  native_import_closure_input_hash_lines \
    Distribution/tests/support/release-source.mjs
  native_result_supervision_input_hash_lines
  native_result_input_hash_lines \
    Distribution/evaluation/src/native-codex.sh \
    Distribution/src/skills/dough-update/SKILL.md \
    Distribution/src/skills/dough-adr-awareness/SKILL.md
}

native_result_report_journey() {
  native_result_finalize_journey
  if [[ -n ${native_case_results_dir} ]]; then
    printf 'result-path: %s\n' "${native_result_attempt_dir}"
  fi
}
