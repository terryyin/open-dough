#!/usr/bin/env bash
# scripts/ci-container.sh states CI's Ubuntu and Node versions and runs the
# dashboard type-check and the browser test group roster's commands; they
# agree with .github/workflows/ci.yml and the browser test group workflow it
# calls (Distribution/tests/ci/ci-container.sh covers the script's own
# behavior).
set -euo pipefail

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
# shellcheck disable=SC1091
# shellcheck source=Distribution/tests/helpers/expect-in-log.bash
source "${source_dir}/Distribution/tests/helpers/expect-in-log.bash"
temporary_dir=$(mktemp -d)
trap 'rm -rf -- "${temporary_dir}"' EXIT
script="${source_dir}/scripts/ci-container.sh"
workflow="${source_dir}/.github/workflows/ci.yml"
browser_workflow="${source_dir}/.github/workflows/browser-test-group.yml"
distribution_workflow="${source_dir}/.github/workflows/distribution-test-group.yml"
browser_install=$(sed -n 's/^      run: \(node scripts\/setup-native\.mjs browser\)$/\1/p' \
  "${source_dir}/.github/actions/install-chromium/action.yml")
[[ -n ${browser_install} ]]

# Prints the value the script states once for NAME, without its quotes and
# across every line a quoted value spans.
stated() {
  awk -v prefix="readonly $1=" -v q="'" '
    !found && index($0, prefix) == 1 {
      found = 1
      $0 = substr($0, length(prefix) + 1)
      quoted = sub("^" q, "")
    }
    found && (!quoted || sub(q "$", "")) { print; exit }
    found { print }
  ' "${script}"
}
ubuntu_version=$(stated ubuntu_version)
node_version=$(cat -- "${source_dir}/.node-version")
if [[ -z ${ubuntu_version} || -z ${node_version} ]]; then
  echo 'FAIL: scripts/ci-container.sh does not state its Ubuntu and Node versions.' >&2
  exit 1
fi

# Every job's runner and every Node setup in the workflows must agree.
sed -n 's/^[[:space:]]*runs-on:[[:space:]]*//p' "${workflow}" "${browser_workflow}" "${distribution_workflow}" > "${temporary_dir}/runners"
sed -n 's/^[[:space:]]*run: bash scripts\/setup-ci-node\.sh[[:space:]]*//p' "${workflow}" "${browser_workflow}" "${distribution_workflow}" > "${temporary_dir}/nodes"
expect_in_log "${temporary_dir}/runners" -Fx -- "ubuntu-${ubuntu_version}"
expect_in_log "${temporary_dir}/nodes" -Fx -- ".node-version"
if grep -vFx -- "ubuntu-${ubuntu_version}" "${temporary_dir}/runners" \
  || grep -vFx -- ".node-version" "${temporary_dir}/nodes"; then
  printf 'FAIL: ci.yml runs on a version other than ubuntu-%s and Node %s (above).\n' \
    "${ubuntu_version}" "${node_version}" >&2
  exit 1
fi

# The diagnostic image bootstraps system libraries on bare Ubuntu; native CI
# uses the runner's libraries and the locked local Playwright package. The
# diagnostic runs the workflow's type-check, suites and runner checks
# together. CI type-checks once in ci.yml's lint job. The standalone dashboard
# jobs install npm dependencies before running their suites. Frontend and E2E
# also install Chromium.
# The diagnostic lists type-check first, independently of CI's acquisition
# order. A substitute `docker` accepts every call and keeps the steps the
# script hands to its container.
mkdir -- "${temporary_dir}/bin"
cat > "${temporary_dir}/bin/docker" << 'DOCKER'
#!/usr/bin/env bash
for argument; do
  [[ ${argument} != BROWSER_GROUP_STEPS=* ]] \
    || printf '%s\n' "${argument#BROWSER_GROUP_STEPS=}" > "${DOCKER_STEPS}"
done
DOCKER
chmod +x "${temporary_dir}/bin/docker"
(cd -- "${source_dir}" && PATH="${temporary_dir}/bin:${PATH}" \
  DOCKER_STEPS="${temporary_dir}/steps" "${BASH}" "${script}" --browser-groups)
sed '1a\
node scripts/setup-native.mjs browser
' "${temporary_dir}/steps" > "${temporary_dir}/stated-groups"
# shellcheck disable=SC2016 # Literal workflow shell.
if ! {
  awk '
    /^  [^ #]/ { lint = ($0 == "  lint:") }
    lint && /^[[:space:]]*(- )?run:/ {
      sub(/^[[:space:]]*(- )?run:[[:space:]]*/, "")
      if ($0 == "node scripts/setup-native.mjs npm") installed = 1
      else if ($0 == "npm run typecheck:dashboard" && installed) typecheck = 1
    }
    END {
      if (!typecheck) exit 1
      print "npm run typecheck:dashboard"
    }
  ' "${workflow}" && awk -v browser_install="${browser_install}" '
    /^[[:space:]]*(- )?run:/ {
      sub(/^[[:space:]]*(- )?run:[[:space:]]*/, "")
      if ($0 == "node scripts/setup-native.mjs npm") installed = 1
    }
    /uses: \.\/\.github\/actions\/install-chromium$/ {
      if (installed) {
        browser = 1
      }
    }
    browser && /^ +exec npm run "\$\{COMMAND\}"$/ { suite = 1 }
    END {
      if (!suite) exit 1
      print browser_install
    }
  ' "${browser_workflow}" && awk '
    function setup(command) {
      if (command == "node scripts/setup-native.mjs npm") installed = 1
      else if (command == "uses: ./.github/actions/install-chromium" && installed)
        browser = 1
    }
    /^  [^ #]/ {
      frontend = ($0 == "  dashboard-frontend:")
      dashboard = frontend || ($0 == "  dashboard-backend:")
      installed = browser = 0
    }
    /^      - / { anchor = "" }
    /^      - &/ { anchor = substr($0, 10) }
    /^      command: / { print "npm run " substr($0, 16) }
    /^      runner-checks-command: / { print "npm run " substr($0, 30) }
    dashboard && /^      - \*/ { setup(anchored[substr($0, 10)]) }
    /^(        |      - )uses: \.\/\.github\/actions\/install-chromium$/ {
      if (anchor != "") anchored[anchor] = substr($0, 9)
      if (dashboard) setup(substr($0, 9))
    }
    /^        run: / {
      command = substr($0, 14)
      if (anchor != "") anchored[anchor] = command
      if (dashboard) {
        setup(command)
        if (command ~ /^exec npm run /) {
          if (!installed || (frontend && !browser)) exit 1
          print substr(command, 6)
        }
      }
    }
  ' "${workflow}"
} > "${temporary_dir}/ci-groups" \
  || ! diff -- "${temporary_dir}/stated-groups" "${temporary_dir}/ci-groups" >&2; then
  echo 'FAIL: the diagnostic container must run CI setup, suites and runner checks.' >&2
  exit 1
fi
