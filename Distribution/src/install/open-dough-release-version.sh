#!/usr/bin/env bash
# Release validation, record comparison, and managed-payload baseline checks.
report_managed_payload_mismatch() {
  local skill_root=$1 managed_file=$2
  printf 'Managed payload mismatch: %s %s\n' "${skill_root}" "${managed_file}" >&2
}
# shellcheck disable=SC1091 # The selective check does not follow companion modules.
# shellcheck source=Distribution/src/install/open-dough-payload-inventory.sh
source "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-payload-inventory.sh"
# Same checked candidate/historical delivery facts consumed by the ordinary
# update decision and public compare; retain its line-based entries contract.
managed_payload_entries() {
  local checkout=$1 self_root result entries
  self_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd) || return 1
  # shellcheck disable=SC2312 # Complete NUL-delimited delivery supplies status.
  {
    IFS= read -r -d '' result || return 1
    if [[ ${result} == read ]]; then
      IFS= read -r -d '' entries || return 1
      printf '%s' "${entries}"
      return
    fi
    report_payload_inventory_issues
  } < <(node "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-payload-comparison.mjs" "${self_root}" "${checkout}")
}
# Read-only dest vs tagged checkout. dest is the dough-update destination;
# skill_root is its native root. No fetches or writes. Callers with a tagged
# tree pass it as checkout; ordinary update fetches first.
managed_payload_unchanged() {
  local dest=$1 checkout=$2
  local self_root skill_root result path
  self_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd) || return 1
  skill_root=$(dirname -- "${dest}") || return 1
  # shellcheck disable=SC2312 # The complete NUL-delimited comparison result supplies the status.
  {
    IFS= read -r -d '' result || return 1
    case ${result} in
      matched) return 0 ;;
      different)
        IFS= read -r -d '' path || return 1
        report_managed_payload_mismatch "${skill_root}" "${path}"
        ;;
      unreadable) report_payload_inventory_issues ;;
      *) return 1 ;;
    esac
    return 1
  } < <(node "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-payload-comparison.mjs" "${self_root}" "${checkout}" "${skill_root}")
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
  node "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-release-records.mjs" VERSION "$1"
}
read_source_record() {
  node "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-release-records.mjs" SOURCE "$1"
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
