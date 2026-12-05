#!/usr/bin/env bash
# Read-only check that a repository's native Open Dough installations match the
# immutable local git tags named by their VERSION records. Performs no fetches
# and no writes to the target.
# shellcheck disable=SC2310,SC2312
set -euo pipefail

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
repo_root=$(cd -- "${script_dir}/.." && pwd)
# shellcheck disable=SC1091
# shellcheck source=Distribution/src/install/open-dough-platform.sh
source "${repo_root}/Distribution/src/install/open-dough-platform.sh"

# shellcheck disable=SC1091
# shellcheck source=Distribution/src/install/open-dough-release-version.sh
source "${repo_root}/Distribution/src/install/open-dough-release-version.sh"

usage() {
  echo "Usage: $0 [target]" >&2
  exit 1
}

if [[ $# -gt 1 ]]; then
  usage
fi

target=${1:-${repo_root}}
if [[ ! -d "${target}" ]]; then
  echo "Target is not a directory: ${target}" >&2
  exit 1
fi
target=$(cd -- "${target}" && pwd)

dests=()
while IFS=$'\t' read -r _ dest; do
  dests+=("${dest}")
done < <(all_destinations_for "${target}")

# The checked result supplies status and facts; Bash owns the public rendering.
{
  IFS= read -r -d '' result || exit 1
  case ${result} in
    matched) exit 0 ;;
    different)
      IFS= read -r -d '' root && IFS= read -r -d '' path || exit 1
      report_managed_payload_mismatch "${root}" "${path}"
      ;;
    refused)
      IFS= read -r -d '' message || exit 1
      printf '%s\n' "${message}" >&2
      ;;
    unreadable) report_payload_inventory_issues ;;
    *) exit 1 ;;
  esac
  exit 1
} < <(node "${script_dir}/check-self-installation.mjs" "${repo_root}" "${target}" ${dests[@]+"${dests[@]}"})
