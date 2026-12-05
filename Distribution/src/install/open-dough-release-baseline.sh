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

# baseline is a clean tagged tree of the release recorded as installed.
recorded_baseline_unchanged() {
  local dest=$1
  local baseline=$2
  local installed=$3

  if ! managed_payload_unchanged "${dest}" "${baseline}"; then
    echo "Installed files do not match recorded release ${installed}; ordinary update requires an unchanged installation." >&2
    return 1
  fi
}

# Read every existing root before fetching any recorded baseline.
release_baseline_candidates() {
  local target=$1 url=$2 latest_version=$3 previous_version=$4
  local current_platform current_dest
  local -a native_roots=()

  while IFS=$'\t' read -r current_platform current_dest; do
    native_roots+=("${current_platform}" "${current_dest}")
  done < <(all_destinations_for "${target}")
  node "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-update-decision-cli.mjs" records \
    "${url}" "${latest_version}" "${previous_version}" "${native_roots[@]}"
}

# A fetched latest checkout is clean and can serve as its recorded baseline.
all_roots_verified_for_release() {
  local target=$1 url=$2 work_root=$3 latest_version=$4 previous_version=$5
  local fetched_version=${latest_version} fetched_checkout=$6
  local candidates current_platform current_dest installed baseline

  candidates=$(release_baseline_candidates "${target}" "${url}" "${latest_version}" "${previous_version}") || return 1
  while IFS=$'\t' read -r current_platform installed current_dest; do
    [[ -n "${installed}" ]] || continue
    if [[ -z "${fetched_checkout}" || "${installed}" != "${fetched_version}" ]]; then
      baseline="${work_root}/baseline-${current_platform}"
      fetch_tagged_release "${url}" "${baseline}" "${installed}" > /dev/null || return 1
      fetched_version=${installed}
      fetched_checkout=${baseline}
    fi
    recorded_baseline_unchanged "${current_dest}" "${fetched_checkout}" "${installed}" || return 1
  done <<< "${candidates}"
}
