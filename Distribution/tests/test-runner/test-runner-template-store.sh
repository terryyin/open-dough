#!/usr/bin/env bash
# Every check the runner starts is given the run's one template store:
# DOUGH_REPOSITORY_TEMPLATE_STORE names a directory that is there while the
# check runs and gone once the run ended.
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
mkdir -p -- "${checks}"

# The substitute check records the store it is given and whether it is there.
cat > "${checks}/observe.sh" << CHECK
#!/usr/bin/env bash
set -euo pipefail
store=\${DOUGH_REPOSITORY_TEMPLATE_STORE:-}
state=missing
[[ ! -d \${store} ]] || state=directory
printf 'store=%s\nstate=%s\n' "\${store}" "\${state}" > '${record}'
CHECK

observe_through_runner "${checks}"
expect_in_log "${record}" -x -F -- "state=directory"
store=$(sed -n 's/^store=//p' "${record}")
if [[ -e ${store} ]]; then
  printf 'FAIL: the template store %s outlived its run.\n' "${store}" >&2
  exit 1
fi
