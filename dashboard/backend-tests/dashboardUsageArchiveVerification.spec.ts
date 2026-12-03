import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, test } from "vitest";
import {
  createDashboardBackup,
  listVerifiedDashboardBackups,
} from "../server/dashboardBackup.ts";
import type { DashboardBackupManifest } from "../server/dashboardBackupArchive.ts";
import { machineDashboardDirectory } from "../server/machineHome.ts";
import { writePagedStore } from "../test-support/usage-history/earlierStores.ts";

test("refuses an archive missing its usage page even when the listed files verify", async () => {
  const scratch = await mkdtemp(path.join(tmpdir(), "dough-usage-archive-"));
  try {
    const home = path.join(scratch, "source");
    const restoredHome = path.join(scratch, "restored");
    const source = machineDashboardDirectory(home);
    const destination = path.join(scratch, "backups");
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
    const command = fileURLToPath(
      new URL("../../scripts/restore-dashboard.mjs", import.meta.url),
    );
    const restoring = promisify(execFile)(
      process.execPath,
      [command, backup.path],
      { env: { ...process.env, HOME: restoredHome } },
    );
    await expect(restoring).rejects.toThrow("missing a required usage page");
    await expect(
      stat(machineDashboardDirectory(restoredHome)),
    ).rejects.toMatchObject({ code: "ENOENT" });
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
});
