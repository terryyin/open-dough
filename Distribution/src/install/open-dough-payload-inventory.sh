#!/usr/bin/env bash
# shellcheck disable=SC2312
# The managed payload a tagged release delivers, read as data from that tag's
# checkout. A directory-format release marks its install.sh with the exact line
#   open_dough_payload_format=directory
# and delivers every file under Distribution/src/skills/; the marker names no
# files. Any other install.sh is list-format, read by its own declaration.
# shellcheck disable=SC1091 # The selective check does not follow companion modules.
# shellcheck source=Distribution/src/install/open-dough-payload-declaration.sh
source "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-payload-declaration.sh"

# Render the reader's NUL-delimited diagnostic facts with Bash's own %q.
report_payload_inventory_issues() {
  local kind detail
  while IFS= read -r -d '' kind && IFS= read -r -d '' detail; do
    case ${kind} in
      message) printf '%s\n' "${detail}" >&2 ;;
      symlink) printf 'Unsafe shipped entry (symlink): %q\n' "${detail}" >&2 ;;
      entry-type) printf 'Unsafe shipped entry (not a file or directory): %q\n' "${detail}" >&2 ;;
      path-name) printf 'Unsafe shipped entry (path name): %q\n' "${detail}" >&2 ;;
      test-material) printf 'Test material in shipped directory: %s\n' "${detail}" >&2 ;;
      *) return 1 ;;
    esac
  done
  return 1
}

payload_inventory() {
  local operation=$1 input=$2 result detail
  {
    IFS= read -r -d '' result || return 1
    if [[ ${result} == read ]]; then
      IFS= read -r -d '' detail || return 1
      printf '%s' "${detail}"
      return
    fi
    report_payload_inventory_issues
  } < <(node "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-payload-inventory.mjs" "${operation}" "${input}")
}

# Release preflight checks the shipped directory independently of the marker.
refuse_invalid_shipped_entries() {
  payload_inventory directory "$1" > /dev/null
}

# Refuses a checkout whose shipped directory differs from its HEAD tree: an
# untracked or ignored entry, or staged or unstaged changed bytes, each named.
# At a pinned tag's HEAD this keeps local drift out of the delivered payload.
refuse_shipped_drift_from_head() {
  local checkout=$1 drift
  drift=$(git -C "${checkout}" --no-optional-locks status --porcelain \
    --untracked-files=all --ignored -- Distribution/src/skills) || return 1
  [[ -z "${drift}" ]] && return 0
  printf 'Pinned checkout differs from its tagged shipped directory; not installing local changes:\n%s\n' \
    "${drift}" >&2
  return 1
}

# Prints the payload paths the release at checkout delivers, one per line.
# A directory-format tree with an invalid entry fails verification.
read_release_payload() {
  payload_inventory release "$1"
}
