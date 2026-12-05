#!/usr/bin/env bash
# Ordinary-update proof that every installed root still holds its recorded
# release, and the refusal outcome when that proof is unavailable.
# Sourced by open-dough-release.sh after platform, version, and resolve modules.
# Predicate functions are used in if/! conditions by design.
# shellcheck disable=SC2310,SC2312

report_unverifiable_installation() {
  local dest=$1
  local outcome=${2:-'refused; preserved the selected installation.'}

  trace_line "apply-unverifiable ${dest}"
  printf 'Outcome: %s\n' "${outcome}"
}

refuse_if_ordinary_unverifiable() {
  local dest=$1
  local supplied_url=$2

  if [[ "${supplied_url}" -eq 0 ]]; then
    report_unverifiable_installation "${dest}"
  fi
}

# Run one update-decision phase with its arguments followed by every native
# root of the target as "platform destination" pairs. Stdin passes through.
run_update_decision() {
  local target=$1
  shift
  local current_platform current_dest
  local -a native_roots=()

  while IFS=$'\t' read -r current_platform current_dest; do
    native_roots+=("${current_platform}" "${current_dest}")
  done < <(all_destinations_for "${target}")
  node "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-update-decision-cli.mjs" \
    "$@" "${native_roots[@]}"
}

# Fetch each recorded baseline once, then decide "current" or "update" from
# every root's bytes. A fetched latest checkout is clean and serves as its own
# recorded baseline.
ordinary_update_decision() {
  local target=$1 url=$2 work_root=$3 latest_version=$4 previous_version=$5
  local fetched_checkout=$6
  local candidates current_platform current_dest installed baseline entries
  local requests=''

  # Read every existing root before fetching any recorded baseline.
  candidates=$(run_update_decision "${target}" records "${url}" "${latest_version}" "${previous_version}") || return 1
  while IFS=$'\t' read -r current_platform installed current_dest; do
    [[ -n "${installed}" ]] || continue
    baseline=${fetched_checkout}
    if [[ -z "${baseline}" || "${installed}" != "${latest_version}" ]]; then
      baseline="${work_root}/baseline-${installed}"
      if [[ ! -d "${baseline}" ]]; then
        fetch_tagged_release "${url}" "${baseline}" "${installed}" > /dev/null || return 1
      fi
    fi
    entries=$(managed_payload_entries "${baseline}") || return 1
    # The last field preserves tabs inside the destination path.
    requests+=$(printf 'root\t%s\t%s\t%s' "${installed}" "$(release_source_dir "${baseline}")/skills" "${current_dest}")$'\n'"${entries}"$'\n'
  done <<< "${candidates}"
  printf '%s' "${requests}" | run_update_decision "${target}" baselines "${latest_version}"
}
