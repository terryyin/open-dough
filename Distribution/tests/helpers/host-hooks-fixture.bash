#!/usr/bin/env bash
# shellcheck disable=SC2034 # Public resolver returns fragment paths through shell variables.
# Host hook settings scenarios and independent assertions. Requires source_dir.
: "${source_dir:?source_dir must be set before sourcing this helper}"

# Retain the public path resolver for callers selecting older/synthetic releases.
# Guard fragments are optional; their resolved paths need not exist.
resolve_host_hook_fragments() {
  local fragment_root=${1:-${source_dir}}
  cursor_fragment="${fragment_root}/Distribution/src/skills/dough-execute-plan/assets/cursor-hooks.json"
  cursor_guard_fragment="${fragment_root}/Distribution/src/skills/dough-product-backlog/assets/cursor-hooks-guard.json"
  claude_fragment="${fragment_root}/Distribution/src/skills/dough-execute-plan/assets/claude-hooks.json"
  claude_guard_fragment="${fragment_root}/Distribution/src/skills/dough-product-backlog/assets/claude-hooks-guard.json"
  codex_guard_fragment="${fragment_root}/Distribution/src/skills/dough-product-backlog/assets/codex-hooks-guard.json"
}

seed_empty_host_settings() {
  node "${source_dir}/Distribution/tests/helpers/host-hook-scenarios.mjs" empty "$1"
}

seed_mergeable_host_settings() {
  node "${source_dir}/Distribution/tests/helpers/host-hook-scenarios.mjs" mergeable "$1"
}

remove_one_cursor_managed_entry() {
  node "${source_dir}/Distribution/tests/helpers/host-hook-scenarios.mjs" removeCursor "$1" "${2:-${source_dir}}"
}

seed_edited_managed_timeout() {
  node "${source_dir}/Distribution/tests/helpers/host-hook-scenarios.mjs" editedTimeout "$1" "${2:-${source_dir}}"
}

assert_unrelated_preserved() {
  node "${source_dir}/Distribution/tests/helpers/host-hook-assertions.mjs" unrelated "$1"
}

assert_managed_host_hooks() {
  node "${source_dir}/Distribution/tests/helpers/host-hook-assertions.mjs" managed "$1" "${2:-${source_dir}}"
}
