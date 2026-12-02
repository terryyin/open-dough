import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeMe } from "./makeMe.mjs";
import { copiedLayer } from "./repository-revision-files.mjs";

const source = fileURLToPath(new URL("../../../", import.meta.url));
const framework = pathToFileURL(
  path.join(source, "node_modules/@playwright/test/index.mjs"),
).href;

// The runner tooling a controlled suite runs, copied from this repository:
// what `copy_runner` copies, the wait and reporter helpers, the dashboard
// suite selection and run preparation, the Dashboard Backend Test group run
// (the import closure of scripts/test-backend.mjs), and the E2E Test
// Playwright configuration importing this repository's framework. Read once
// per process.
let runnerLayer;
export function suiteRunnerLayer() {
  if (runnerLayer) return runnerLayer;
  const staging = mkdtempSync(path.join(tmpdir(), "dough-local-suite-runner-"));
  try {
    mkdirSync(path.join(staging, "scripts"));
    const copied = spawnSync(
      "bash",
      [
        "-c",
        'source "$1"; copy_runner "$2"',
        "copy-runner",
        path.join(source, "Distribution/tests/helpers/copy-runner.bash"),
        staging,
      ],
      { encoding: "utf8" },
    );
    assert.equal(copied.status, 0, copied.stderr);
    const runner = copiedLayer(
      staging,
      readdirSync(path.join(staging, "scripts")).map(
        (name) => `scripts/${name}`,
      ),
    );
    const helpers = copiedLayer(source, [
      "Distribution/tests/helpers/wait-for.bash",
      "Distribution/tests/support/node-test-failures-reporter.mjs",
      "Distribution/tests/support/node-test-case-outcomes-reporter.mjs",
      "Distribution/tests/support/check-stop-report.bash",
      "scripts/test-backend.mjs",
      "scripts/dashboard-group-run.mjs",
      "scripts/retained-playwright.mjs",
      "scripts/spec-times-format.mjs",
      "dashboard/test-support/support/testFiles.mjs",
      "dashboard/test-support/support/suiteDeadline.mjs",
      "dashboard/test-support/support/browserArgs.ts",
      "dashboard/test-support/support/browserTestGroups.mjs",
      "dashboard/test-support/support/fullSuiteSelection.mjs",
      "dashboard/test-support/support/groupSelection.mjs",
      "dashboard/test-support/support/groupOutputs.mjs",
      "dashboard/test-support/support/groupProof.mjs",
      "dashboard/test-support/support/groupVitest.mjs",
      "dashboard/test-support/support/proofRecordTypes.ts",
      "dashboard/test-support/support/runnerConfig.mjs",
      "dashboard/test-support/support/runnerSettings.mjs",
    ]);
    const withFramework = (config) =>
      readFileSync(path.join(source, config), "utf8").replace(
        '"@playwright/test"',
        JSON.stringify(framework),
      );
    runnerLayer = {
      files: {
        ...runner.files,
        ...helpers.files,
        "e2e/playwright.config.mts": withFramework("e2e/playwright.config.ts"),
      },
      executables: [...runner.executables, ...helpers.executables],
    };
    return runnerLayer;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

// A `needle` spec, its `test` from `testModule`, that records its start and
// waits for release.
const needleSpec = (testModule) => `
import {test} from ${JSON.stringify(testModule)};
import {existsSync, writeFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
test('needle', async () => {
  writeFileSync(process.env.OBSERVE + '/start', '');
  while (!existsSync(process.env.OBSERVE + '/release')) await delay(20);
});
`;

// The controlled suites a case runs: `count` probe checks that record their
// start and wait for release, a nested check, a workflow declaring one share
// for a split run and one shard for each browser group's job (its
// configuration reads that job), an E2E probe spec with its configuration, and
// a Dashboard Backend Test probe spec with its Vitest configuration.
export function controlledSuites(count) {
  const files = {};
  for (let index = 0; index < count; index++)
    files[`checks/probe-${index}.sh`] = `#!/usr/bin/env bash
set -euo pipefail
mkdir -p "$OBSERVE"
if [[ \${IGNORE_TERM:-} == 1 ]]; then trap '' TERM; fi
printf '%s\\n' "$$" > "$OBSERVE/pid-${index}"
if [[ -n \${PREVIOUS_CHECK:-} ]]; then
  ps -p "$(cat "$PREVIOUS_CHECK")" -o stat= > "$OBSERVE/predecessor-state" || true
fi
touch "$OBSERVE/start-${index}"
if [[ -n \${NESTED_WORKTREE:-} ]]; then
  OPEN_DOUGH_TEST_DIR="$NESTED_WORKTREE/nested" NESTED_WORKTREE='' OBSERVE="$OBSERVE/nested" TZ=Europe/London LC_ALL=C bash "$NESTED_WORKTREE/scripts/test.sh"
  touch "$OBSERVE/nested-returned"
fi
while [[ ! -e $OBSERVE/release ]]; do read -r -t 0.05 _ < "$OBSERVE/wakeup" || true; done
exit "\${PROBE_EXIT:-0}"
`;
  return makeMe.aRepository
    .withRevision("controlled suites", {
      backlog: null,
      files: {
        ...files,
        ".github/workflows/ci.yml": [
          "jobs:\n  distribution-tests:\n    strategy:\n      matrix:\n        share: [1]\n",
          ...["dashboard-frontend", "dashboard-backend", "e2e"].map(
            (job) => `  ${job}:\n    with:\n      shards: "[1]"\n`,
          ),
        ].join(""),
        "nested/pass.sh":
          '#!/usr/bin/env bash\nmkdir -p "$OBSERVE"\ntouch "$OBSERVE/start"\n',
        "dashboard/controlled-e2e.config.mts": `
import config from '../e2e/playwright.config.mts';
export default { ...config, projects: [{name:'controlled'}], testMatch: /probe[.]spec[.]mts$/,
  timeout: 120_000, reporter: 'line', use: {}, globalSetup: './controlled-setup.mjs' };
`,
        "dashboard/controlled-setup.mjs": `
import {writeFileSync} from 'node:fs';
import {releaseLocalSuites} from '../scripts/local-test-suite.mjs';
export default async (resolved) => {
    writeFileSync(process.env.OBSERVE + '/workers', String(resolved.workers));
    return releaseLocalSuites;
};
`,
        "dashboard/tests/probe.spec.mts": needleSpec(framework),
        "dashboard/backend.vitest.config.mts": `
export default { test: { include: ['dashboard/backend-tests/**/*.spec.ts'],
  includeTaskLocation: true, environment: 'node', testTimeout: 120_000 } };
`,
        "dashboard/backend-tests/probe.spec.ts": needleSpec("vitest"),
      },
    })
    .please();
}
