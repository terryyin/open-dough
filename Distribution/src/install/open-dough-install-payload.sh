#!/usr/bin/env bash
# shellcheck disable=SC1091,SC2154,SC2310,SC2312
# Read the source checkout's payload inventory into managed_files and copy it
# into each native destination.
# Sourced by install.sh, bringing the platform and host-hook helpers.
# Caller assigns source_dir, target, recorded_source, force, and replace_verified.
# shellcheck source=Distribution/src/install/open-dough-platform.sh
source "${source_dir}/Distribution/src/install/open-dough-platform.sh"
# shellcheck source=Distribution/src/install/open-dough-register-hooks.sh
source "${source_dir}/Distribution/src/install/open-dough-register-hooks.sh"
# shellcheck source=Distribution/src/install/open-dough-payload-inventory.sh
source "${source_dir}/Distribution/src/install/open-dough-payload-inventory.sh"

# Takes managed_files from the source's payload inventory, refusing a source
# whose inventory is unreadable.
read_source_payload() {
  local managed_file payload
  payload=$(read_release_payload "${source_dir}") || {
    echo "Client payload is unreadable: ${source_dir}" >&2
    exit 1
  }
  managed_files=()
  while IFS= read -r managed_file; do
    managed_files+=("${managed_file}")
  done <<< "${payload}"
}

# Send the release inventory and resolved roots to the checked installer.
run_payload_installation() {
  local phase=$1
  printf '%s\n' "${managed_files[@]}" | node "${source_dir}/Distribution/src/install/open-dough-installation-cli.mjs" \
    "${phase}" "${mode}" "${source_dir}/Distribution/src/skills" "${version}" "${recorded_source}" "${native_roots[@]}"
}

install_payload() {
  read_source_payload
  [[ -f "${source_dir}/Distribution/src/install/open-dough-release.sh" ]] || { echo "This installer requires Distribution/src/install/open-dough-release.sh in the source checkout." >&2 && exit 1; }
  version=$(bash "${source_dir}/Distribution/src/install/open-dough-release.sh" validate-checkout "${source_dir}")
  if host_hook_fragments_present "${source_dir}"; then
    preflight_host_hook_destinations "${source_dir}" "${target}" || exit 1
  fi

  local mode=ordinary
  if [[ ${force} -eq 1 ]]; then
    mode=forced
  elif [[ ${replace_verified} -eq 1 ]]; then
    mode=replace-verified
  fi
  local phase=install write_plan
  local -a native_roots=()
  while IFS=$'\t' read -r selected_platform destination; do
    root=$(dirname -- "${destination}")
    native_roots+=("${selected_platform}" "${root}" "${destination}")
  done < <(all_destinations_for "${target}")

  if host_hook_fragments_present "${source_dir}"; then
    write_plan=$(run_payload_installation preflight) || exit $?
    preflight_host_hooks "${source_dir}" "${target}" || exit 1
    phase=after-preflight
  fi
  run_payload_installation "${phase}" || exit $?

  if host_hook_fragments_present "${source_dir}"; then
    apply_host_hooks "${source_dir}" "${target}" || {
      if [[ ${write_plan} == write ]]; then
        echo "Hook registration failed after managed payload writes. Installed files may be incomplete. Recover with an explicit --force reinstall." >&2
      fi
      exit 1
    }
  fi
}
