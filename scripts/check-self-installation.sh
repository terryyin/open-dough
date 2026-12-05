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

helper="${repo_root}/Distribution/src/install/open-dough-release.sh"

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

if ! git -C "${target}" rev-parse --is-inside-work-tree > /dev/null 2>&1; then
  echo "Target is not a git work tree: ${target}" >&2
  exit 1
fi

tagged_tree=$(mktemp -d)
trap 'rm -rf -- "${tagged_tree}"' EXIT

dests=()
while IFS=$'\t' read -r _ dest; do
  dests+=("${dest}")
done < <(all_destinations_for "${target}")

recorded_version=$(node "${script_dir}/check-self-installation-records.mjs" "${target}" ${dests[@]+"${dests[@]}"}) || exit 1

if ! git -C "${target}" rev-parse --verify --quiet "refs/tags/v${recorded_version}" > /dev/null; then
  echo "No numeric release tag v${recorded_version} in ${target}" >&2
  exit 1
fi

if ! git -C "${target}" archive --format=tar "v${recorded_version}" | tar -x -C "${tagged_tree}"; then
  echo "Failed to materialize local tag v${recorded_version} from ${target}" >&2
  exit 1
fi

for dest in "${dests[@]}"; do
  bash "${helper}" compare-payload "${dest}" "${tagged_tree}"
done
