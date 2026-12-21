#!/usr/bin/env bash
# The environment every check runs in: the Bash floor, the developer-tool Git
# started directly on macOS, CI's Git state, CI's uncolored output, and no
# cloud host.
# Sourced by scripts/test.sh before any check starts; sets test_bash.

# shellcheck disable=SC1091
# shellcheck source=scripts/bash-floor.bash
source "$(dirname -- "${BASH_SOURCE[0]}")/bash-floor.bash"
require_bash_floor 'rerun the tests'

# On macOS, Apple's /usr/bin/git is a launcher that asks `xcrun` for the
# developer-tool Git on every call. When that launcher is the first `git` on
# PATH, the developer-tool Git is resolved once here and its directory goes on
# PATH immediately before /usr/bin, so every check starts the same binary
# directly and anything earlier on PATH still wins. The directory itself is
# used, not a link to that Git, which reports another `--exec-path` through a
# link. Linux, a Git earlier on PATH, and an unresolved developer tool leave
# PATH as it is.
start_developer_git_directly() {
  local launcher=/usr/bin/git first_git developer_git search_path=":${PATH}:"
  local launcher_dir=${launcher%/*}
  [[ ${OSTYPE} == darwin* ]] || return 0
  first_git=$(type -P git) || return 0
  [[ ${first_git} == "${launcher}" ]] || return 0
  developer_git=$(/usr/bin/xcrun -f git 2> /dev/null) || return 0
  [[ ${developer_git} == /* && -x ${developer_git} && ${developer_git} != "${launcher}" ]] || return 0
  search_path=${search_path/:${launcher_dir}:/:${developer_git%/*}:${launcher_dir}:}
  search_path=${search_path#:}
  PATH=${search_path%:}
}
start_developer_git_directly
unset -f start_developer_git_directly

# Every check sees CI's Git state, whatever the caller's configuration: no
# global, XDG, system, or inherited `git -c` settings, identity variables, or
# repository-location variables (an inherited alternate object store lets a
# fixture repository skip writing objects it later cannot serve); this list
# replaces any inherited GIT_CONFIG_COUNT set. Background maintenance is off so no detached repack outlives a fixture; a push over the local
# transport drops this list, so a pushed-to bare remote needs its own setting
# (see Distribution/tests/README.md). No identity or default branch is set, as in CI, and
# useConfigOnly makes a missing identity fail here as it does there.
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
unset GIT_CONFIG_PARAMETERS GIT_AUTHOR_NAME GIT_AUTHOR_EMAIL \
  GIT_COMMITTER_NAME GIT_COMMITTER_EMAIL \
  GIT_DIR GIT_WORK_TREE GIT_COMMON_DIR GIT_INDEX_FILE GIT_OBJECT_DIRECTORY \
  GIT_ALTERNATE_OBJECT_DIRECTORIES
export GIT_CONFIG_COUNT=3 \
  GIT_CONFIG_KEY_0=maintenance.auto GIT_CONFIG_VALUE_0=false \
  GIT_CONFIG_KEY_1=gc.auto GIT_CONFIG_VALUE_1=0 \
  GIT_CONFIG_KEY_2=user.useConfigOnly GIT_CONFIG_VALUE_2=true

# Output is uncolored, as in CI, whatever color the caller's shell forces, so
# a check comparing tool output sees the same bytes locally and in CI.
unset FORCE_COLOR NO_COLOR

# No check runs as cloud-hosted work, even inside a hosted session: the start
# commands (Distribution/src/skills/dough-execute-plan/scripts/hosted-start.mjs)
# read these signals and refuse an ordinary start there. A check of hosted work
# sets its own. The dashboard and E2E runners clear the same signals
# (dashboard/test-support/support/disposableTestMachine.mjs).
unset CLAUDE_CODE_REMOTE CODEX_CAAS_SESSION_ID CODEX_ENVIRONMENT_ID
