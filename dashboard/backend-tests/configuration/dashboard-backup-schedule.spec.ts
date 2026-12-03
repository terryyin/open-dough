import assert from "node:assert/strict";
import {
  mkdir,
  mkdtemp,
  readdir,
  realpath,
  rename,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { listVerifiedDashboardBackups } from "../../server/dashboardBackup.ts";
import {
  readDashboardBackupSettings,
  runConfiguredDashboardBackup,
  runDueDashboardBackup,
  saveDashboardBackupDestination,
} from "../../server/dashboardBackupSettings.ts";
import { machineDashboardDirectory } from "../../server/machineHome.ts";

const day = 24 * 60 * 60 * 1000;
const firstDay = Date.parse("2026-12-01T10:00:00.000Z");
let home: string;
let destination: string;

beforeEach(async () => {
  home = await realpath(
    await mkdtemp(path.join(tmpdir(), "dough-backup-schedule-")),
  );
  destination = path.join(home, "private-backups");
  await mkdir(machineDashboardDirectory(home), { recursive: true });
  await mkdir(destination, { mode: 0o700 });
  vi.stubEnv("HOME", home);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(home, { recursive: true, force: true });
});

const checkAt = (at: number) => runDueDashboardBackup(() => new Date(at));

test("a manual backup postpones the due check by a day, then one check publishes the next copy", async () => {
  await checkAt(firstDay);
  expect(await readdir(machineDashboardDirectory(home))).toEqual([]);

  await saveDashboardBackupDestination(destination);
  const manual = (await runConfiguredDashboardBackup()).latest;
  assert(manual);
  const due = Date.parse(manual.capturedAt) + day;
  await checkAt(due - 1);
  expect(await listVerifiedDashboardBackups(destination)).toEqual([manual]);

  await checkAt(due);
  const backups = await listVerifiedDashboardBackups(destination);
  expect(backups).toHaveLength(2);
  expect(backups[0]?.capturedAt).toBe(new Date(due).toISOString());
  expect(readDashboardBackupSettings().latest).toEqual(backups[0]);
});

test("two concurrent due checks publish one backup", async () => {
  await saveDashboardBackupDestination(destination);
  await Promise.all([checkAt(firstDay), checkAt(firstDay)]);
  const backups = await listVerifiedDashboardBackups(destination);
  expect(backups).toHaveLength(1);
  expect(readDashboardBackupSettings().latest).toEqual(backups[0]);
});

test("a failed due backup keeps the latest copy and shows the problem until the destination returns", async () => {
  await saveDashboardBackupDestination(destination);
  await checkAt(firstDay);
  const previous = readDashboardBackupSettings().latest;
  assert(previous);
  const detached = `${destination}-detached`;
  await rename(destination, detached);

  await checkAt(firstDay + day);
  const failed = readDashboardBackupSettings();
  expect(failed.latest).toEqual(previous);
  expect(failed.problem).toContain("Backup destination is unavailable");
  await expect(readdir(destination)).rejects.toMatchObject({ code: "ENOENT" });

  await rename(detached, destination);
  await checkAt(firstDay + day + 1);
  const recovered = readDashboardBackupSettings();
  expect(recovered.problem).toBeUndefined();
  expect(await listVerifiedDashboardBackups(destination)).toEqual([
    recovered.latest,
    previous,
  ]);
});
