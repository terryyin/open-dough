// A starter creates the runner directory, then spawns the runner detached.
// The runner spends its module load before it watches that directory. A test
// that owns the home can remove it in that window (the server is already
// gone, and the exit fallback has been withdrawn). The runner must exit
// instead of creating the directory again and staying up as an orphan that
// nothing stops after the test process ends.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import {
  ensureCursorRunner,
  stopCursorRunner,
} from "../../server/hosts/cursor/runnerClient.ts";
import {
  cursorRunnerDirectory,
  readCursorRunnerAddress,
} from "../../server/hosts/cursor/runnerPaths.ts";
import { cursorRunnerChildEnvironment } from "../../server/hosts/cursor/runnerProcess.ts";
import { runnersFor } from "../../test-support/support/cursorRunnerJourney.ts";
import { repoRoot } from "../../test-support/support/repositoryRoot.ts";

const runnerMain = path.join(
  repoRoot,
  "dashboard/server/hosts/cursor/runnerMain.ts",
);

test("a runner exits when its starter directory was removed before it started", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "dough-runner-discarded-"));
  const home = path.join(root, "home");
  mkdirSync(home);
  const directory = cursorRunnerDirectory(home);
  const child = spawn(
    process.execPath,
    ["--experimental-transform-types", "--no-warnings", runnerMain],
    {
      stdio: "ignore",
      env: cursorRunnerChildEnvironment(process.env, home),
    },
  );
  const exited = new Promise<number | null>((resolve) => {
    child.once("exit", resolve);
  });
  onTestFinished(async () => {
    if (child.exitCode === null) child.kill("SIGKILL");
    await exited;
    rmSync(root, { recursive: true, force: true });
  });
  await expect.poll(() => child.exitCode, { timeout: 15_000 }).toBe(0);
  expect(existsSync(directory)).toBe(false);
});

test("a runner cannot recreate a starter directory removed just after its first existence check", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "dough-runner-discarded-"));
  const home = path.join(root, "home");
  const directory = cursorRunnerDirectory(home);
  mkdirSync(directory, { recursive: true });
  const removed = path.join(root, "owner-removed");
  // Reproduce the external owner removing its home between the runner's
  // observation and its next directory operation, without unrelated timing.
  const interleave = `
    import fs from "node:fs";
    import { syncBuiltinESMExports } from "node:module";
    const exists = fs.existsSync;
    fs.existsSync = (file) => {
      const found = exists(file);
      if (found && file === ${JSON.stringify(directory)}) {
        fs.existsSync = exists;
        syncBuiltinESMExports();
        fs.rmSync(${JSON.stringify(home)}, { recursive: true, force: true });
        fs.writeFileSync(${JSON.stringify(removed)}, "");
      }
      return found;
    };
    syncBuiltinESMExports();
  `;
  const child = spawn(
    process.execPath,
    [
      "--experimental-transform-types",
      "--no-warnings",
      "--import",
      `data:text/javascript,${encodeURIComponent(interleave)}`,
      runnerMain,
    ],
    {
      stdio: "ignore",
      env: cursorRunnerChildEnvironment(process.env, home),
    },
  );
  const exited = new Promise<number | null>((resolve) => {
    child.once("exit", resolve);
  });
  onTestFinished(async () => {
    if (child.exitCode === null) child.kill("SIGKILL");
    await exited;
    rmSync(root, { recursive: true, force: true });
  });
  await expect.poll(() => existsSync(removed), { timeout: 3_000 }).toBe(true);
  await expect
    .poll(
      () =>
        child.exitCode ??
        (readCursorRunnerAddress(home) === undefined
          ? "starting"
          : "recreated runner"),
      { timeout: 3_000 },
    )
    .toBe(0);
  expect(existsSync(directory)).toBe(false);
});

test("a runner started for one home does not remain under another after that home is removed", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "dough-runner-home-"));
  const requested = path.join(root, "home");
  const other = path.join(root, "other");
  mkdirSync(requested);
  mkdirSync(other);
  const previous = process.env["HOME"];
  process.env["HOME"] = other;
  onTestFinished(async () => {
    if (previous === undefined) delete process.env["HOME"];
    else process.env["HOME"] = previous;
    await stopCursorRunner(requested);
    await stopCursorRunner(other);
    rmSync(root, { recursive: true, force: true });
  });
  expect(await ensureCursorRunner(requested)).toBe(true);
  rmSync(requested, { recursive: true, force: true });
  await expect.poll(() => runnersFor(other), { timeout: 3_000 }).toBe(0);
  await expect.poll(() => runnersFor(requested), { timeout: 3_000 }).toBe(0);
});
