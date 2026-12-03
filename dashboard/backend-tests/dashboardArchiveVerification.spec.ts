import { execFile } from "node:child_process";
import {
  mkdtemp,
  readFile,
  rename,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterEach, beforeEach, expect, test } from "vitest";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  createDashboardBackup,
  listVerifiedDashboardBackups,
} from "../server/dashboardBackup.ts";
import type { DashboardBackupManifest } from "../server/dashboardBackupArchive.ts";
import { appendLaunchHistory } from "../server/launchHistory.ts";
import { machineDashboardDirectory } from "../server/machineHome.ts";
import { writePagedStore } from "../test-support/usage-history/earlierStores.ts";

const restoreCommand = fileURLToPath(
  new URL("../../scripts/restore-dashboard.mjs", import.meta.url),
);
const run = promisify(execFile);
let scratch: string;
let home: string;
let restoredHome: string;
let source: string;
let destination: string;

beforeEach(async () => {
  scratch = await mkdtemp(path.join(tmpdir(), "dough-archive-verification-"));
  home = path.join(scratch, "source");
  restoredHome = path.join(scratch, "restored");
  source = machineDashboardDirectory(home);
  destination = path.join(scratch, "backups");
});

afterEach(async () => {
  await rm(scratch, { recursive: true, force: true });
});

function restore(archive: string) {
  return run(process.execPath, [restoreCommand, archive], {
    env: { ...process.env, HOME: restoredHome },
  });
}

test("refuses an archive missing its usage page even when the listed files verify", async () => {
  writePagedStore(home, {
    version: 1,
    tasks: {},
    observations: {},
    associations: {},
    gaps: [{ code: "missing-token-components", sessionId: "saved-session" }],
  });
  const backup = await createDashboardBackup(destination, { source });
  const page = backup.contents.find((file) =>
    file.includes("usage.json.pages/"),
  );
  if (!page) throw new Error("Expected a captured usage page.");
  await rm(path.join(backup.path, path.dirname(page)), { recursive: true });
  const manifestFile = path.join(backup.path, "manifest.json");
  const manifest = JSON.parse(
    await readFile(manifestFile, "utf8"),
  ) as DashboardBackupManifest;
  const entries = manifest.entries.filter(({ path: file }) => file !== page);
  await writeFile(manifestFile, JSON.stringify({ ...manifest, entries }));

  expect(await listVerifiedDashboardBackups(destination)).toEqual([]);
  await expect(restore(backup.path)).rejects.toThrow(
    "missing a required usage page",
  );
  await expect(
    stat(machineDashboardDirectory(restoredHome)),
  ).rejects.toMatchObject({ code: "ENOENT" });
});

test("refuses a linked history directory even when it contains the original bytes", async () => {
  const leftAt = "2026-01-15T12:00:00.000Z";
  const project = makeMe.aPublishedSource.openDough.please();
  const record = makeMe.aLaunchRecord
    .executing({
      source: project.id,
      identity: "SEED-1#retained",
      title: "Retained launch",
    })
    .launchedAt(leftAt)
    .please();
  await appendLaunchHistory(
    [{ project: project.id, record, leftAt, reason: "aged-out" }],
    home,
  );
  const backup = await createDashboardBackup(destination, { source });
  const directory = path.join(backup.path, "launch-history");
  const outside = path.join(scratch, "history-outside-backup");
  await rename(directory, outside);
  await symlink(outside, directory);

  expect(await listVerifiedDashboardBackups(destination)).toEqual([]);
  await expect(restore(backup.path)).rejects.toMatchObject({ code: 1 });
  await expect(
    stat(machineDashboardDirectory(restoredHome)),
  ).rejects.toMatchObject({ code: "ENOENT" });
});
