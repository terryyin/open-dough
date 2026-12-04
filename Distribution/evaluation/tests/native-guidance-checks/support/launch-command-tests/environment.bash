#!/usr/bin/env bash
# Shared macOS sandbox setup and environment observations for the portable
# Distribution check and the E2E launch-command evaluation. The caller sources
# the native sandbox functions and prepares the case environment first.
# shellcheck disable=SC2154,SC2312 # Sourced sandbox state; inspect ps from the exported PATH.

# Prepares the actual write sandbox with a credential-free runtime layout.
prepare_launch_sandbox() {
  local work=$1 arm=$2 protected=$3 runtime="$1/runtime"
  mkdir -p -- "${runtime}/packages/standalone/current/bin" "${work}/host"
  : > "${runtime}/packages/standalone/current/bin/codex"
  ln -s "${runtime}/packages/standalone/current/bin/codex" "${work}/host/codex"
  PATH="${work}/host:${PATH}" native_codex_prepare "${arm}" "${protected}"
  [[ ${native_codex_isolate} == 1 ]]
}

check_launch_sandbox() {
  local arm=$1 protected=$2
  [[ $(command -v ps) == "${arm}/environment/bin/ps" && ! -u ${arm}/environment/bin/ps ]]
  codesign --verify "${arm}/environment/bin/ps"
  [[ -L ${TMPDIR} && ${TMPDIR} -ef ${arm}/environment/tmp ]]
  ((${#TMPDIR} < 30))
  native_codex_wrap touch "${arm}/sandbox-writable"
  "${native_codex_command[@]}"
  [[ -f ${arm}/sandbox-writable ]]
  native_codex_wrap touch "${protected}/.forbidden"
  if "${native_codex_command[@]}" 2> /dev/null; then
    echo 'FAIL: protected source was writable' >&2
    return 1
  fi
  [[ ! -e ${protected}/.forbidden ]]
}
