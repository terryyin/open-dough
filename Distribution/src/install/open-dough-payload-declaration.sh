#!/usr/bin/env bash
# Read a payload declaration without evaluating an installer.
# shellcheck disable=SC2312 # Bash 3.2 adapter for the checked reader.
read_managed_files_declaration() {
  node "$(dirname -- "${BASH_SOURCE[0]}")/open-dough-payload-declaration.mjs" "$1"
}
