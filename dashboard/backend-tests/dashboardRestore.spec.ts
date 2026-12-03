import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createDashboardBackup } from "../server/dashboardBackup.ts";
import { restoreDashboardBackup } from "../server/dashboardRestore.ts";
import { machineDashboardDirectory } from "../server/machineHome.ts";
import { saveTerminalTheme } from "../server/terminalTheme.ts";

let scratch: string;
let target: string;
let archive: string;

beforeEach(async () => {
  scratch = await mkdtemp(path.join(tmpdir(), "dough-restore-"));
  const home = path.join(scratch, "source");
  const destination = path.join(scratch, "backups");
  await mkdir(machineDashboardDirectory(home), { recursive: true });
  await mkdir(destination);
  vi.stubEnv("HOME", home);
  saveTerminalTheme("light");
  archive = (await createDashboardBackup(destination)).path;
  const restoredHome = path.join(scratch, "restored");
  target = machineDashboardDirectory(restoredHome);
  vi.stubEnv("HOME", restoredHome);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(scratch, { recursive: true, force: true });
});

test("refuses an occupied target and leaves it untouched", async () => {
  const sentinel = path.join(target, "current-data");
  await mkdir(target, { recursive: true });
  await writeFile(sentinel, "keep current data");

  await expect(restoreDashboardBackup(archive)).rejects.toThrow(
    "move that directory aside, then retry",
  );
  expect(await readFile(sentinel, "utf8")).toBe("keep current data");
});

async function moveFirstEntry(to: string) {
  const file = path.join(archive, "manifest.json");
  const manifest = JSON.parse(await readFile(file, "utf8")) as {
    entries: [{ path: string }];
  };
  const [first, ...rest] = manifest.entries;
  const entries = [{ ...first, path: to }, ...rest];
  await writeFile(file, JSON.stringify({ ...manifest, entries }));
}

test("refuses a corrupted archive and an entry outside the data directory, installing nothing", async () => {
  const theme = path.join(archive, "terminal-theme.json");
  const saved = await readFile(theme);
  await writeFile(theme, "{}");
  await expect(restoreDashboardBackup(archive)).rejects.toThrow(
    "verification failed for terminal-theme.json",
  );

  await rm(theme);
  // The escaping entry's bytes match, so only its path is refused.
  await writeFile(path.join(archive, "..", "outside.json"), saved);
  await moveFirstEntry("../outside.json");
  await expect(restoreDashboardBackup(archive)).rejects.toMatchObject({
    name: "ZodError",
  });

  await expect(stat(target)).rejects.toMatchObject({ code: "ENOENT" });
  await expect(stat(path.dirname(target))).rejects.toMatchObject({
    code: "ENOENT",
  });
});
