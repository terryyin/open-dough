#!/usr/bin/env bash
# Every check the runner starts finds Git by name without Apple's launcher:
# when the caller's first `git` on PATH is macOS's /usr/bin/git, which asks
# `xcrun` for the developer-tool Git on every call, the check's `git` is that
# developer-tool Git itself, reporting the launcher's `--exec-path`. A `git`
# earlier on the caller's PATH still wins, and elsewhere PATH is the caller's.
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
# shellcheck disable=SC1091
# shellcheck source=Distribution/tests/helpers/expect-in-log.bash
source "${source_dir}/Distribution/tests/helpers/expect-in-log.bash"
# shellcheck disable=SC1091
# shellcheck source=Distribution/tests/helpers/observe-through-runner.bash
source "${source_dir}/Distribution/tests/helpers/observe-through-runner.bash"
temporary_dir=$(mktemp -d)
trap 'rm -rf -- "${temporary_dir}"' EXIT
checks="${temporary_dir}/checks"
record="${temporary_dir}/record"
earlier="${temporary_dir}/earlier"
tools="${temporary_dir}/tools"
mkdir -p -- "${checks}" "${earlier}" "${tools}"

# The substitute check records the Git its name finds inside the runner.
cat > "${checks}/observe.sh" << CHECK
#!/usr/bin/env bash
set -euo pipefail
{
  printf 'git=%s\n' "\$(command -v git)"
  printf 'exec-path=%s\n' "\$(git --exec-path)"
  printf 'path=%s\n' "\${PATH}"
} > '${record}'
CHECK

# Runs the observing check through the runner under the caller PATH given.
observe_under() {
  rm -f -- "${record}"
  observe_through_runner "${checks}" PATH="$1"
}

# On macOS the caller's PATH selects the launcher: the system directories
# behind the Bash this check runs in, as the runner that started this check
# has already put the developer-tool Git on this check's own PATH.
launcher=/usr/bin/git
caller_path=${PATH}
if [[ ${OSTYPE} == darwin* ]]; then
  bash_path=$(type -P bash)
  ln -s -- "${bash_path}" "${tools}/bash"
  caller_path="${tools}:/usr/bin:/bin:/usr/sbin:/sbin"
fi
caller_exec_path=$(PATH=${caller_path} git --exec-path)

observe_under "${caller_path}"
expect_in_log "${record}" -x -F -- "exec-path=${caller_exec_path}"
if [[ ${OSTYPE} == darwin* ]]; then
  if grep -q -x -F -- "git=${launcher}" "${record}"; then
    echo "FAIL: the check's git is Apple's launcher." >&2
    cat -- "${record}" >&2
    exit 1
  fi
else
  expect_in_log "${record}" -x -F -- "path=${caller_path}"
fi

# A Git the caller placed earlier on PATH is the one the check finds.
caller_git=$(PATH=${caller_path} type -P git)
printf '#!/bin/sh\nexec %q "$@"\n' "${caller_git}" > "${earlier}/git"
chmod +x "${earlier}/git"
observe_under "${earlier}:${caller_path}"
expect_in_log "${record}" -x -F -- "git=${earlier}/git"
expect_in_log "${record}" -x -F -- "path=${earlier}:${caller_path}"
