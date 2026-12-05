#!/usr/bin/env bash
# Release validation, record comparison, and managed-payload baseline checks.
report_managed_payload_mismatch() {
  local skill_root=$1 managed_file=$2
  printf 'Managed payload mismatch: %s %s\n' "${skill_root}" "${managed_file}" >&2
}
# shellcheck disable=SC1091 # The selective check does not follow companion modules.
# shellcheck source=Distribution/src/install/open-dough-payload-inventory.sh
source "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-payload-inventory.sh"
# Read-only dest vs tagged checkout. dest is the dough-update destination;
# skill_root is its native root. No fetches or writes. Callers with a tagged
# tree pass it as checkout; ordinary update fetches first.
managed_payload_unchanged() {
  local dest=$1
  local checkout=$2
  local skill_root managed_file historical_files
  local self_root source current_payload mismatch=''
  local -a files=() delivered=()

  # The current side of the comparison is the payload inventory of this
  # file's own source checkout, which ships in the same commit.
  self_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
  if ! current_payload=$(read_release_payload "${self_root}"); then
    return 1
  fi
  while IFS= read -r managed_file; do
    files+=("${managed_file}")
  done <<< "${current_payload}"

  if ! historical_files=$(read_release_payload "${checkout}"); then
    return 1
  fi
  source=$(release_source_dir "${checkout}")
  skill_root=$(dirname -- "${dest}")
  for managed_file in "${files[@]}"; do
    # Source presence does not imply delivery: an older release may have
    # omitted an existing reference from its installer declaration. New paths
    # must still be absent so replacement cannot overwrite unrelated files.
    if [[ ! -e "${source}/skills/${managed_file}" ]] \
      || [[ $'\n'${historical_files}$'\n' != *$'\n'"${managed_file}"$'\n'* ]]; then
      if [[ -e "${skill_root}/${managed_file}" ]]; then
        mismatch=${managed_file}
        break
      fi
      continue
    fi
    if [[ ! -f "${source}/skills/${managed_file}" ]] \
      || [[ ! -f "${skill_root}/${managed_file}" ]]; then
      mismatch=${managed_file}
      break
    fi
    delivered+=("${managed_file}")
  done
  # One compare covers every delivered file. A difference, or an unexpected
  # read, walks them with cmp so the first mismatch in declaration order is
  # reported.
  if [[ -z "${mismatch}" ]] && ((${#delivered[@]} > 0)) \
    && payload_bytes_run match "${source}/skills" "${skill_root}" \
      "${delivered[@]}" 2> /dev/null; then
    return 0
  fi
  # The guarded expansion keeps an empty list safe under Bash 3.2 set -u.
  for managed_file in ${delivered[@]+"${delivered[@]}"}; do
    if ! cmp -s -- "${skill_root}/${managed_file}" \
      "${source}/skills/${managed_file}"; then
      report_managed_payload_mismatch "${skill_root}" "${managed_file}"
      return 1
    fi
  done
  if [[ -n "${mismatch}" ]]; then
    report_managed_payload_mismatch "${skill_root}" "${mismatch}"
    return 1
  fi
}
read_version_file() {
  local file=$1
  local version='' extra=''
  if [[ ! -f "${file}" ]]; then
    echo "Missing version file: ${file}" >&2
    return 1
  fi
  {
    IFS= read -r version || true
    IFS= read -r extra || true
  } < "${file}"
  if [[ -n "${extra}" ]]; then
    echo "Malformed version file: ${file}" >&2
    return 1
  fi
  if ! is_release_version "${version}"; then
    echo "Malformed version: ${version}" >&2
    return 1
  fi
  printf '%s\n' "${version}"
}
changelog_has_dated_entry() {
  local checkout=$1
  local version=$2
  local changelog="${checkout}/CHANGELOG.md"
  if [[ ! -f "${changelog}" ]]; then
    echo "Missing changelog: ${changelog}" >&2
    return 1
  fi
  if ! grep -Eq "^## ${version} - [0-9]{4}-[0-9]{2}-[0-9]{2}$" "${changelog}"; then
    echo "Missing dated changelog entry for ${version}" >&2
    return 1
  fi
}
validate_checkout() {
  local checkout=$1
  local version
  version=$(read_version_file "${checkout}/VERSION") || return 1
  changelog_has_dated_entry "${checkout}" "${version}" || return 1
  printf '%s\n' "${version}"
}
read_record() {
  local file=$1
  local version='' extra='' remainder=''
  if [[ ! -e "${file}" ]]; then
    return 0
  fi
  if [[ ! -f "${file}" ]]; then
    echo "Malformed installed record: ${file}" >&2
    return 2
  fi
  {
    IFS= read -r version || true
    IFS= read -r extra || true
    remainder=$(cat)
  } < "${file}"
  if [[ -n "${extra}" || -n "${remainder}" ]] || ! is_release_version "${version}"; then
    echo "Malformed installed record: ${file}" >&2
    return 2
  fi
  printf '%s\n' "${version}"
}
read_source_record() {
  local file=$1
  local source='' extra='' remainder=''
  if [[ ! -e "${file}" ]]; then
    echo "Missing installed source record: ${file}" >&2
    return 1
  fi
  if [[ ! -f "${file}" ]]; then
    echo "Malformed installed source record: ${file}" >&2
    return 2
  fi
  {
    IFS= read -r source || true
    IFS= read -r extra || true
    remainder=$(cat)
  } < "${file}"
  if [[ -z "${source}" || -n "${extra}" || -n "${remainder}" ]]; then
    echo "Malformed installed source record: ${file}" >&2
    return 2
  fi
  printf '%s\n' "${source}"
}
# Bridge the shell callers to the shared release selection and ordering.
release_selection_run() {
  local helper
  helper="$(dirname -- "${BASH_SOURCE[0]}")/open-dough-release-selection-cli.mjs"
  node "${helper}" "$@"
}

compare_versions() {
  release_selection_run compare "$1" "$2"
}
