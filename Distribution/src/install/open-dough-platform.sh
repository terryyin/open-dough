#!/usr/bin/env bash
# shellcheck disable=SC2312
# Shared platform destinations, requested-version refusal, and payload bytes.
# Sourced by install.sh and open-dough-release.sh.

release_source_dir() {
  printf '%s\n' "$1/Distribution/src"
}

is_release_version() {
  [[ "$1" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
}

refuse_requested_version() {
  echo "Open Dough installs and updates the latest numeric release only. Requested-version updates are not supported." >&2
  exit 1
}

looks_like_version_request() {
  local arg=$1

  [[ "${arg}" == --version || "${arg}" == --tag || "${arg}" == --release ]] && return 0
  [[ "${arg}" == v*.*.* ]] && return 0
  is_release_version "${arg}"
}

destination_for() {
  local target=$1
  local platform=$2

  case "${platform}" in
    codex)
      printf '%s\n' "${target}/.agents/skills/dough-update"
      ;;
    cursor)
      # Cursor also discovers the shared .agents root. Keep cursor as a
      # supported invoking-tool hint without creating a duplicate payload.
      printf '%s\n' "${target}/.agents/skills/dough-update"
      ;;
    claude)
      printf '%s\n' "${target}/.claude/skills/dough-update"
      ;;
    *)
      echo "Unsupported platform: ${platform}. Supported platforms: codex, cursor, claude." >&2
      return 1
      ;;
  esac
}

all_platforms() {
  printf '%s\n' codex cursor claude
}

# The selected platform is only the invoking-tool hint. Successful operations
# always use the complete native topology below.
all_destinations_for() {
  local target=$1
  local platform destination
  local seen=''

  for platform in $(all_platforms); do
    destination=$(destination_for "${target}" "${platform}")
    if [[ " ${seen} " == *" ${destination} "* ]]; then
      continue
    fi
    seen="${seen} ${destination}"
    printf '%s\t%s\n' "${platform}" "${destination}"
  done
}

# Run the byte helper for update baseline comparisons and fixture copies.
payload_bytes_run() {
  local mode=$1 source_root=$2 dest_root=$3
  shift 3
  local helper
  helper="$(dirname -- "${BASH_SOURCE[0]}")/open-dough-payload-bytes.mjs"
  printf '%s\n' "$@" | node "${helper}" "${mode}" "${source_root}" "${dest_root}"
}
