#!/usr/bin/env bash
# Creates the participant's pinned workspace and records its source changes.
# The native case installs dependencies and prepares its environment separately.
# shellcheck disable=SC2034,SC2312 # Sourced case state; the observer reads what Git gives.

case_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
case_revision=4b75c28885e49ace352561cad01907926e066fdd
case_source=${NATIVE_GUIDANCE_CHECK_OPEN_DOUGH_SOURCE:-https://github.com/terryyin/open-dough.git}

# Builds ROOT/workspace at the pinned revision, commits the overlay, and
# installs the payload from PAYLOAD_DIR for HOST. Saves its starting tree.
case_materialize_source() {
  local root=$1 payload=$2 host=$3 workspace="$1/workspace"
  git init -q "${workspace}" \
    && git -C "${workspace}" fetch -q --depth 1 "${case_source}" "${case_revision}" \
    && git -C "${workspace}" -c advice.detachedHead=false checkout -q --detach FETCH_HEAD \
    && cp -R -- "${case_dir}/overlay/." "${workspace}/" \
    && git -C "${workspace}" add -A -- dashboard e2e \
    && git -C "${workspace}" -c user.name=Open-Dough -c user.email=open-dough@example.invalid \
      commit -qm 'Select reasoning effort for launches' \
    || return
  delivery_evidence_install_payload "${payload}" "${workspace}" "${host}" --force || return
  case_basis=$(case_tree "${workspace}" "${root}/basis.index")
}

# The sha256 of the overlay tree's sorted `sha256  path` manifest.
case_overlay_identity() {
  (cd -- "${case_dir}/overlay" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 shasum -a 256) \
    | shasum -a 256 | cut -d ' ' -f 1
}

# The tree of WORKSPACE's files, tracked or not ignored, through the scratch
# index INDEX, leaving the workspace's own index alone.
case_tree() {
  rm -f -- "$2"
  GIT_INDEX_FILE=$2 git -C "$1" add -A && GIT_INDEX_FILE=$2 git -C "$1" write-tree
}

# Prints the turn-N source fields of WORKSPACE and keeps its final change
# against the starting state as EVIDENCE/final-turn-N.diff.
case_observe_change() {
  local workspace=$1 turn=$2 evidence=$3 final
  mkdir -p -- "${evidence}"
  final=$(case_tree "${workspace}" "${evidence}/final.index")
  rm -f -- "${evidence}/final.index"
  git -C "${workspace}" diff --binary "${case_basis}" "${final}" > "${evidence}/final-turn-${turn}.diff"
  if [[ -s ${evidence}/final-turn-${turn}.diff ]]; then
    printf 'turn-%s-source: changed\n' "${turn}"
  else
    printf 'turn-%s-source: unchanged\n' "${turn}"
  fi
  printf 'turn-%s-changed-files: %s\n' "${turn}" \
    "$(git -C "${workspace}" diff --name-only "${case_basis}" "${final}" | paste -sd ' ' -)"
}
