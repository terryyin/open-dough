import { chmodSync, readdirSync, writeFileSync } from "node:fs";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  createDashboardBackup,
  listVerifiedDashboardBackups,
} from "../server/dashboardBackup.ts";
import { machineDashboardDirectory } from "../server/machineHome.ts";
import {
  projectConfigurationFile,
  type ProjectEnvironment,
} from "../server/projectConfiguration.ts";

let scratch: string;
let source: string;
let destination: string;

beforeEach(async () => {
  scratch = await mkdtemp(path.join(tmpdir(), "dough-dashboard-backup-"));
  source = machineDashboardDirectory(path.join(scratch, "home"));
  destination = path.join(scratch, "backups");
  await mkdir(source, { recursive: true, mode: 0o700 });
});

afterEach(async () => {
  await rm(scratch, { recursive: true, force: true });
});

async function saveProject(environment: ProjectEnvironment): Promise<string> {
  const project = makeMe.aConfiguredProject
    .with({
      id: `${environment}-project`,
      label: `Project for ${environment}`,
      repository: `example/${environment}`,
      localPath: path.join(scratch, environment),
    })
    .please();
  const file = path.basename(projectConfigurationFile(environment));
  await writeFile(path.join(source, file), `${JSON.stringify([project])}\n`);
  return file;
}

test("lists a verified capture of both saved project documents", async () => {
  const development = await saveProject("development");
  const production = await saveProject("production");
  const capturedAt = "2026-10-22T04:05:06.000Z";

  const backup = await createDashboardBackup(destination, {
    source,
    now: () => new Date(capturedAt),
  });

  expect(await listVerifiedDashboardBackups(destination)).toEqual([
    {
      path: backup.path,
      capturedAt,
      contents: [development, production],
      verified: true,
    },
  ]);
  for (const file of [development, production]) {
    expect(await readFile(path.join(backup.path, file))).toEqual(
      await readFile(path.join(source, file)),
    );
  }
});

test("publishes the archive and every file with owner-only access", async () => {
  await saveProject("development");
  const backup = await createDashboardBackup(destination, { source });

  expect((await stat(backup.path)).mode & 0o777).toBe(0o700);
  for (const file of await readdir(backup.path)) {
    expect((await stat(path.join(backup.path, file))).mode & 0o777).toBe(0o600);
  }
});

test("leaves the last verified backup selectable when the destination refuses publication", async () => {
  await saveProject("development");
  const predecessor = await createDashboardBackup(destination, { source });
  try {
    await expect(
      createDashboardBackup(destination, {
        source,
        now: () => {
          // The stage exists and remains writable. The destination refuses its rename.
          chmodSync(destination, 0o500);
          return new Date("2026-10-22T04:05:06.000Z");
        },
      }),
    ).rejects.toMatchObject({ code: "EACCES", syscall: "rename" });
    expect(await listVerifiedDashboardBackups(destination)).toEqual([
      predecessor,
    ]);
  } finally {
    await chmod(destination, 0o700);
  }
});

test("leaves the last verified backup selectable when staged contents fail verification", async () => {
  await saveProject("development");
  const predecessor = await createDashboardBackup(destination, { source });

  await expect(
    createDashboardBackup(destination, {
      source,
      now: () => {
        const stage = readdirSync(destination).find((entry) =>
          entry.startsWith(".unfinished-"),
        );
        if (!stage) throw new Error("The backup stage has not been created.");
        writeFileSync(
          path.join(destination, stage, "unexpected"),
          "extra data",
        );
        return new Date("2026-10-22T04:05:06.000Z");
      },
    }),
  ).rejects.toThrow("Unexpected dashboard backup contents");

  expect(await listVerifiedDashboardBackups(destination)).toEqual([
    predecessor,
  ]);
});

test("offers only complete published backups whose data still verifies", async () => {
  const file = await saveProject("production");
  const predecessor = await createDashboardBackup(destination, { source });
  const interrupted = await createDashboardBackup(destination, { source });
  const damaged = await createDashboardBackup(destination, { source });

  await rename(
    interrupted.path,
    path.join(destination, ".unfinished-interrupted"),
  );
  const damagedFile = path.join(damaged.path, file);
  const bytes = await readFile(damagedFile);
  bytes[0] = 0;
  await writeFile(damagedFile, bytes);

  expect(await listVerifiedDashboardBackups(destination)).toEqual([
    predecessor,
  ]);
});

test("refuses a backup destination inside the dashboard data directory", async () => {
  const file = await saveProject("development");

  await expect(
    createDashboardBackup(path.join(source, "backups"), { source }),
  ).rejects.toThrow("outside the dashboard data directory");
  expect(await readdir(source)).toEqual([file]);
});

test("refuses a missing backup destination beneath an alias to the dashboard data directory", async () => {
  const file = await saveProject("development");
  const alias = path.join(scratch, "alias");
  await symlink(source, alias, "dir");

  await expect(
    createDashboardBackup(path.join(alias, "backups"), { source }),
  ).rejects.toThrow("outside the dashboard data directory");
  expect(await readdir(source)).toEqual([file]);
});
