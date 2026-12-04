# Optional restores use exact platform and input keys. All acquisition and
# validation steps retain their ordinary failure gate.
native_workflow_cache_guard() {
  local browser_gate=''
  if [[ ${1##*/} == browser-test-group.yml ]]; then
    browser_gate='inputs.chromium && '
  fi
  awk -v browser_gate="${browser_gate}" '
    function finish() {
      if (cache) {
        caches++
        if (tolerate != 1 || !action || !identity || !deadline || !prerequisite ||
            (cache == "watcher" && (!path || !key)))
          bad = 1
      }
    }
    /^ *- ((name|uses):|[&*])/ || /^        (name:|uses: \.\/\.github\/actions\/cache-chromium$)/ {
      finish()
      cache = ""
      if ($0 ~ /uses: \.\/\.github\/actions\/cache-chromium$/) {
        cache = "chromium"
        expected_id = "id: playwright-cache"
        expected_gate = "if: ${{ " browser_gate "!cancelled() && steps.npm.outcome == \047success\047 }}"
      } else if ($0 ~ /name: Cache pinned watcher Codex$/) {
        cache = "watcher"
        expected_id = "id: watcher-codex-cache"
        expected_path = "path: ${{ runner.temp }}/watcher-codex-npm/_cacache"
        expected_key = "key: watcher-codex-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles(\047scripts/pinned-watcher-codex.mjs\047) }}"
        expected_gate = "if: ${{ steps.watcher-codex-selection.outputs.needed == \047true\047 }}"
      }
      tolerate = identity = path = key = prerequisite = deadline = 0
      action = (cache == "chromium")
    }
    /restore-keys:|--with-deps|if:.*always\(/ { bad = 1 }
    /continue-on-error:/ {
      if (!cache || $0 !~ /continue-on-error: true$/) bad = 1
      tolerate++
    }
    cache && /uses: actions\/cache@v[0-9]+$/ { action = 1 }
    cache {
      line = $0
      sub(/^ */, "", line)
      if (line == expected_id) identity = 1
      if (cache == "watcher" && line == expected_path) path = 1
      if (cache == "watcher" && line == expected_key) key = 1
      if (line == expected_gate) prerequisite = 1
      if (line == "timeout-minutes: 1") deadline = 1
    }
    END { finish(); if (bad || caches == 0) exit 1 }
  ' "$@"
}

native_chromium_cache_actions() {
  local cache="$1/cache-chromium/action.yml" install="$1/install-chromium/action.yml" temp=$2 fallback
  grep -Fqx -- '    - uses: actions/cache@v6' "${cache}"
  grep -Fqx -- '        path: ~/.cache/ms-playwright' "${cache}"
  grep -Fqx -- "        key: playwright-chromium-\${{ runner.os }}-\${{ runner.arch }}-\${{ hashFiles('package-lock.json') }}" "${cache}"
  grep -Fqx -- '        SEGMENT_DOWNLOAD_TIMEOUT_MINS: "1"' "${cache}"
  if grep -Eq -- 'restore-keys:|timeout-minutes:|continue-on-error:' "${cache}"; then
    echo 'FAIL: Chromium cache action changes the cache key or its caller-owned failure boundary.' >&2
    return 1
  fi

  # Replay the cache-failure step that appends the clean browser path.
  grep -Fqx -- "    - if: \${{ !cancelled() && inputs.cache-outcome == 'failure' }}" "${install}"
  fallback=$(awk '/^      run: \|$/ { block = 1; next } block && /^        / { print substr($0, 9); next } block { exit }' "${install}")
  RUNNER_TEMP="${temp}" GITHUB_ENV="${temp}/chromium-fallback.env" \
    bash -eo pipefail -c "${fallback}" > "${temp}/chromium-fallback.log"
  grep -Fqx -- '::warning::Chromium cache restore failed. Installing the locked browser directly.' "${temp}/chromium-fallback.log"
  grep -Fqx -- "PLAYWRIGHT_BROWSERS_PATH=${temp}/playwright-chromium" "${temp}/chromium-fallback.env"
}
