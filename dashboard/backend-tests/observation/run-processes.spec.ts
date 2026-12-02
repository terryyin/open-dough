// A run ends every process it started, proven from Node Vitest cases that each
// run Playwright itself, the E2E runner, on a temporary config whose specs are
// the substitutes in ../../test-support/fixtures/run-processes. Each worker ends what descends from it when it
// exits (../../test-support/support/processGroup.ts): each page journey starts a preview
// server, which starts its Cursor runner, and after the run, passing or
// failing with a teardown past its timeout, no process carrying that run's
// identity remains. A process no worker can reach that way -- one whose
// parent was already gone, left by a test whose teardown is abandoned -- is
// ended and named by the run's own teardown (../../test-support/support/runLifecycle.ts,
// ../../test-support/support/runProcesses.ts), which fails the run. The identity is a
// variable only the inner run's environment holds, which its workers, their
// servers, and the runners pass on, so processes of other runs and checkouts
// on this machine are never counted or signalled. Each case waits for its
// nested Playwright run (5-11 s), so it takes its own nestedRunTimeoutMs.

import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { sharedDashboardBuild } from "../../test-support/support/dashboardBuild.ts";
import { runInnerPlaywright } from "../../test-support/support/innerPlaywright.ts";
import { processAlive } from "../../test-support/support/processGroup.ts";
import { quietReporter } from "../../test-support/support/proofRecordRun.ts";
import { repoRoot } from "../../test-support/support/repositoryRoot.ts";
import {
  endRunProcesses,
  processesOfRun,
  runIdVariable,
  type RunProcess,
} from "../../test-support/support/runProcesses.ts";
import { sharedServerBundle } from "../../test-support/support/serverBundle.ts";

const substitutes = path.join(
  repoRoot,
  "dashboard",
  "test-support",
  "fixtures",
  "run-processes",
);
const support = path.join(repoRoot, "dashboard", "test-support", "support");
const nestedRunTimeoutMs = 60_000;

function innerConfig(workDir: string, spec: string) {
  // A teardown gets the config's timeout, so a short one keeps the
  // abandoned teardown short.
  return {
    testDir: substitutes,
    testMatch: spec,
    outputDir: path.join(workDir, "test-results"),
    retries: 0,
    workers: 1,
    timeout: 5_000,
    reporter: [["line"]],
  };
}

// Preview substitutes open a page under this run's shared app and server
// bundle. Prepare both here so the nested 5s budget is not spent waiting for
// a cold first consumer (../../test-support/support/backendGlobalSetup.ts).
async function readyPreviewArtifacts(): Promise<void> {
  await Promise.all([sharedDashboardBuild(), sharedServerBundle()]);
}

// Runs the substitute under a run identity of this test's own, with no
// teardown sweep, and reports what the workers' own exits left; any found
// are then ended, so this check leaves none.
async function runSubstitute(
  spec: string,
  { preview = false }: { readonly preview?: boolean } = {},
): Promise<{
  readonly status: number | null;
  readonly output: string;
  readonly remaining: RunProcess[];
}> {
  if (preview) await readyPreviewArtifacts();
  const workDir = mkdtempSync(path.join(tmpdir(), "run-processes-"));
  try {
    const runId = randomUUID();
    const run = await runInnerPlaywright(workDir, innerConfig(workDir, spec), {
      [runIdVariable]: runId,
    });
    return {
      status: run.status,
      output: `${run.stdout}${run.stderr}`,
      remaining: await endRunProcesses(runId, { settleMs: 10_000 }),
    };
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

test(
  "a passing run leaves none of its processes running",
  async () => {
    const run = await runSubstitute("passing.proof.ts", { preview: true });

    expect(run.status, run.output).toBe(0);
    expect(run.remaining).toEqual([]);
  },
  nestedRunTimeoutMs,
);

test(
  "a run whose teardown outlasts its timeout leaves none of its processes running",
  async () => {
    const run = await runSubstitute("held-teardown.proof.ts", {
      preview: true,
    });

    expect(run.status, run.output).not.toBe(0);
    expect(run.output).toContain('Tearing down "page" exceeded');
    expect(run.remaining).toEqual([]);
  },
  nestedRunTimeoutMs,
);

test(
  "a run that times out while a production process runs leaves none of its processes running",
  async () => {
    const run = await runSubstitute("production-timeout.proof.ts");

    expect(run.status, run.output).not.toBe(0);
    expect(run.output).toContain("Test timeout of 5000ms exceeded");
    expect(run.remaining).toEqual([]);
  },
  nestedRunTimeoutMs,
);

// Each group runner's setup shares this sweep.
for (const [runner, globalSetup] of [
  ["Dashboard Backend Test: ", "backendGlobalSetup.ts"],
  ["E2E Test: ", "e2eGlobalSetup.ts"],
] as const)
  test(
    `${runner}a run's own teardown ends a process its workers could not reach and fails naming it`,
    async () => {
      // The inner run uses the suite's global setup to take its own run identity
      // and sweep at its end.
      const workDir = mkdtempSync(path.join(tmpdir(), "run-processes-"));
      const record = path.join(workDir, "orphan.json");
      try {
        const run = await runInnerPlaywright(
          workDir,
          {
            ...innerConfig(workDir, "orphan-held-teardown.proof.ts"),
            timeout: 3_000,
            reporter: [[quietReporter]],
            globalSetup: path.join(support, globalSetup),
          },
          { OPEN_DOUGH_ORPHAN_RECORD: record },
        );
        const output = `${run.stdout}${run.stderr}`;
        const orphan = JSON.parse(readFileSync(record, "utf8")) as {
          pid: number;
          runId: string;
        };
        expect(run.status, output).not.toBe(0);
        expect(output).toContain(
          'Test timeout of 3000ms exceeded while running "afterEach" hook.',
        );
        expect(output).toContain("ERROR outside a test:");
        expect(output).toContain(
          "The run left 1 of its processes running after its workers exited, now ended.",
        );
        expect(output).toContain(`pid ${String(orphan.pid)} (up `);
        expect(output).toContain("dough-run-processes-orphan");
        expect(processAlive(orphan.pid)).toBe(false);
        expect(processesOfRun(orphan.runId)).toEqual([]);
      } finally {
        rmSync(workDir, { recursive: true, force: true });
      }
    },
    nestedRunTimeoutMs,
  );
