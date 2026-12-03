import { execFile } from "node:child_process";
import { chmodSync } from "node:fs";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  stat,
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
  type VerifiedDashboardBackup,
} from "../server/dashboardBackup.ts";
import { machineDashboardDirectory } from "../server/machineHome.ts";
import { projectConfigurationFile } from "../server/projectConfiguration.ts";

const projectFile = path.basename(projectConfigurationFile("production"));
const restoreCommand = fileURLToPath(
  new URL("../../scripts/restore-dashboard.mjs", import.meta.url),
);
const run = promisify(execFile);
let scratch: string;
let source: string;
let destination: string;

async function saveProject(installation: string): Promise<string> {
  const directory = machineDashboardDirectory(path.join(scratch, installation));
  const project = makeMe.aConfiguredProject
    .with({
      id: installation,
      label: `Project for ${installation}`,
      repository: `example/${installation}`,
      localPath: path.join(scratch, installation),
    })
    .please();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(
    path.join(directory, projectFile),
    `${JSON.stringify([project])}\n`,
  );
  return directory;
}

beforeEach(async () => {
  scratch = await realpath(
    await mkdtemp(path.join(tmpdir(), "dough-backup-retention-")),
  );
  destination = path.join(scratch, "backups");
  source = await saveProject("source");
});

afterEach(async () => {
  await rm(scratch, { recursive: true, force: true });
});

function capture(day: number, installation = source) {
  return createDashboardBackup(destination, {
    source: installation,
    now: () => new Date(Date.UTC(2026, 0, day)),
  });
}

async function captureThrough(
  day: number,
): Promise<[VerifiedDashboardBackup, ...VerifiedDashboardBackup[]]> {
  const backups: [VerifiedDashboardBackup, ...VerifiedDashboardBackup[]] = [
    await capture(1),
  ];
  for (let i = 2; i <= day; i++) backups.push(await capture(i));
  return backups;
}

test("keeps the seven newest verified copies owned by this installation", async () => {
  const other = await capture(0, await saveProject("other-installation"));
  const unrelated = path.join(destination, "keep.txt");
  await writeFile(unrelated, "unrelated");
  const incomplete = path.join(
    destination,
    "dashboard-backup-2025-12-01T00-00-00.000Z-00000000-0000-0000-0000-000000000000",
  );
  await mkdir(incomplete, { mode: 0o700 });
  const own = await captureThrough(8);

  expect(await listVerifiedDashboardBackups(destination)).toEqual([
    ...own.slice(1).reverse(),
    other,
  ]);
  await expect(stat(own[0].path)).rejects.toMatchObject({ code: "ENOENT" });
  expect(await readFile(unrelated, "utf8")).toBe("unrelated");
  expect((await stat(incomplete)).isDirectory()).toBe(true);
});

test("preserves the retained set when publication is refused", async () => {
  const own = await captureThrough(7);
  try {
    await expect(
      createDashboardBackup(destination, {
        source,
        now: () => {
          chmodSync(destination, 0o500);
          return new Date(Date.UTC(2026, 0, 8));
        },
      }),
    ).rejects.toMatchObject({ code: "EACCES", syscall: "rename" });
    expect(await listVerifiedDashboardBackups(destination)).toEqual(
      own.reverse(),
    );
  } finally {
    await chmod(destination, 0o700);
  }
});

test("reports a refused expiry and keeps the new verified backup", async () => {
  const own = await captureThrough(7);
  const oldest = own[0];
  await chmod(oldest.path, 0o500);
  try {
    const newest = await capture(8);
    expect(newest.verified).toBe(true);
    expect(newest.retentionProblem).toContain(
      "Could not expire older dashboard backups",
    );
    expect(newest.retentionProblem).toContain(oldest.path);
    expect(
      (await listVerifiedDashboardBackups(destination)).map(({ path }) => path),
    ).toEqual([newest.path, ...own.reverse().map(({ path }) => path)]);
  } finally {
    await chmod(oldest.path, 0o700);
  }
});

test("preserves the published successor when its timestamp ties the oldest copy", async () => {
  const own = await captureThrough(7);
  const newest = await capture(1);

  expect(await listVerifiedDashboardBackups(destination)).toEqual([
    ...own.slice(1).reverse(),
    newest,
  ]);
});

test("keeps version 1 copies without installation ownership restorable", async () => {
  const legacy = await capture(0);
  const manifestPath = path.join(legacy.path, "manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as Record<
    string,
    unknown
  >;
  delete manifest.installationId;
  await writeFile(manifestPath, JSON.stringify(manifest));
  const own = await captureThrough(8);

  expect(await listVerifiedDashboardBackups(destination)).toEqual([
    ...own.slice(1).reverse(),
    legacy,
  ]);
  const restored = path.join(scratch, "legacy-restore");
  await run(process.execPath, [restoreCommand, legacy.path], {
    env: { ...process.env, HOME: restored },
  });
  expect(
    await readFile(path.join(machineDashboardDirectory(restored), projectFile)),
  ).toEqual(await readFile(path.join(source, projectFile)));
});

test("stores ownership privately and leaves it outside the recovered data", async () => {
  const backup = await capture(1);
  const identity = "backup-installation-id";
  expect((await stat(path.join(source, identity))).mode & 0o777).toBe(0o600);
  expect(backup.contents).toEqual([projectFile]);
  await expect(stat(path.join(backup.path, identity))).rejects.toMatchObject({
    code: "ENOENT",
  });

  const restored = path.join(scratch, "restore");
  await run(process.execPath, [restoreCommand, backup.path], {
    env: { ...process.env, HOME: restored },
  });
  await expect(
    stat(path.join(machineDashboardDirectory(restored), identity)),
  ).rejects.toMatchObject({ code: "ENOENT" });
});
