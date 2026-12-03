import { spawnSync } from "node:child_process";
import {
  chmod,
  link,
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
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, test } from "vitest";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  createDashboardBackup,
  listVerifiedDashboardBackups,
  type VerifiedDashboardBackup,
} from "../server/dashboardBackup.ts";
import type { DashboardBackupManifest } from "../server/dashboardBackupArchive.ts";
import { projectConfigurationDocumentName } from "../server/configuredProjectDocument.ts";
import { machineDashboardDirectory } from "../server/machineHome.ts";
import {
  configuredProjects,
  mountProjectConfiguration,
  type ConfiguredProject,
  type ProjectEnvironment,
} from "../server/projectConfiguration.ts";
import { withRestoredEnv } from "../test-support/support/testEnv.ts";

const repository = fileURLToPath(new URL("../../", import.meta.url));
const environments = ["production", "development"] as const;
const productionFile = projectConfigurationDocumentName("production");

let scratch: string;
let source: string;
let home: string;
let target: string;
let destination: string;
let backup: VerifiedDashboardBackup;
const projects = new Map<ProjectEnvironment, ConfiguredProject>();

beforeEach(async () => {
  scratch = await mkdtemp(path.join(tmpdir(), "dough-dashboard-restore-"));
  source = machineDashboardDirectory(path.join(scratch, "source"));
  home = path.join(scratch, "restored-home");
  target = machineDashboardDirectory(home);
  destination = path.join(scratch, "backups");
  await mkdir(home);
  await mkdir(source, { recursive: true });
  for (const environment of environments) {
    const project = makeMe.aConfiguredProject
      .with({
        id: `${environment}-project`,
        label: `Project for ${environment}`,
        repository: `example/${environment}`,
        localPath: path.join(scratch, environment),
      })
      .please();
    projects.set(environment, project);
    await writeFile(
      path.join(source, projectConfigurationDocumentName(environment)),
      `${JSON.stringify([project])}\n`,
    );
  }
  backup = await createDashboardBackup(destination, { source });
});

afterEach(() => rm(scratch, { recursive: true, force: true }));

function restore(archive: string) {
  return spawnSync(
    "npm",
    ["--silent", "run", "restore:dashboard", "--", archive],
    {
      cwd: repository,
      encoding: "utf8",
      env: { ...process.env, HOME: home },
    },
  );
}

test("restores both saved project lists for normal dashboard initialization", () => {
  const result = restore(backup.path);
  expect(result.status, result.stderr).toBe(0);

  const restoreEnvironment = withRestoredEnv({ HOME: home });
  try {
    for (const environment of environments) {
      const close = mountProjectConfiguration(environment);
      try {
        expect(configuredProjects()).toEqual([projects.get(environment)]);
      } finally {
        close();
      }
    }
  } finally {
    restoreEnvironment();
  }
});

test("installs a directory and project documents with owner-only access", async () => {
  expect(restore(backup.path).status).toBe(0);

  expect((await stat(target)).mode & 0o777).toBe(0o700);
  for (const file of backup.contents) {
    expect((await stat(path.join(target, file))).mode & 0o777).toBe(0o600);
  }
});

test("refuses occupied data and explains how to retry", async () => {
  const sentinel = path.join(target, "current-projects");
  await mkdir(target, { recursive: true });
  await writeFile(sentinel, "keep current data");

  const result = restore(backup.path);

  expect(result.status, result.stderr).toBe(1);
  expect(result.stderr).toContain("move that directory aside, then retry");
  expect(await readFile(sentinel, "utf8")).toBe("keep current data");
  expect(await listVerifiedDashboardBackups(destination)).toEqual([backup]);
});

test("retries from the same verified backup after a restore was interrupted before publication", async () => {
  const parent = path.dirname(target);
  const unfinished = path.join(parent, ".dashboard-restore-previous");
  await mkdir(unfinished, { recursive: true, mode: 0o700 });
  await writeFile(path.join(unfinished, "partial"), "partial data");
  const sibling = path.join(parent, "other-dough-data");
  await writeFile(sibling, "keep other data");

  const result = restore(backup.path);

  expect(result.status, result.stderr).toBe(0);
  expect(await readdir(target)).toEqual(backup.contents.toSorted());
  expect(await readFile(path.join(unfinished, "partial"), "utf8")).toBe(
    "partial data",
  );
  expect(await readFile(sibling, "utf8")).toBe("keep other data");
  expect(await listVerifiedDashboardBackups(destination)).toEqual([backup]);
});

test("leaves the verified backup available when the filesystem refuses staging", async () => {
  const parent = path.dirname(target);
  await mkdir(parent, { mode: 0o500 });
  try {
    const result = restore(backup.path);

    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toContain("mkdtemp");
    expect(await readdir(parent)).toEqual([]);
    expect(await listVerifiedDashboardBackups(destination)).toEqual([backup]);
  } finally {
    await chmod(parent, 0o700);
  }
});

async function editManifest(
  directory: string,
  edit: (manifest: DashboardBackupManifest) => unknown,
) {
  const file = path.join(directory, "manifest.json");
  const bytes = await readFile(file, "utf8");
  const manifest = JSON.parse(bytes) as DashboardBackupManifest;
  await writeFile(file, JSON.stringify(edit(manifest)));
}

const invalidBackups: {
  invalid: string;
  damage: (backup: { directory: string; projectFile: string }) => Promise<void>;
}[] = [
  {
    invalid: "an unsupported manifest version",
    damage: ({ directory }) =>
      editManifest(directory, (manifest) => ({ ...manifest, version: 999 })),
  },
  {
    invalid: "duplicate entries",
    damage: ({ directory }) =>
      editManifest(directory, ({ entries, ...manifest }) => ({
        ...manifest,
        entries: [...entries, ...entries],
      })),
  },
  {
    invalid: "an entry outside the data directory",
    damage: ({ directory }) =>
      editManifest(directory, ({ entries, ...manifest }) => ({
        ...manifest,
        entries: [
          { ...entries[0], path: "../outside.json" },
          ...entries.slice(1),
        ],
      })),
  },
  {
    invalid: "an unexpected file",
    damage: ({ directory }) =>
      writeFile(path.join(directory, "unexpected"), "extra data", {
        mode: 0o600,
      }),
  },
  {
    invalid: "corrupted project bytes",
    damage: async ({ projectFile }) => {
      const bytes = await readFile(projectFile);
      bytes[0] = 0;
      await writeFile(projectFile, bytes);
    },
  },
  {
    invalid: "a symbolic link in place of a project document",
    damage: async ({ projectFile }) => {
      const linked = path.join(scratch, "linked-projects.json");
      await rename(projectFile, linked);
      await symlink(linked, projectFile);
    },
  },
  {
    invalid: "a hard-linked project document",
    damage: ({ projectFile }) =>
      link(projectFile, path.join(scratch, "linked-projects.json")),
  },
];

test.each(invalidBackups)(
  "refuses $invalid and keeps the earlier backup selectable",
  async ({ damage }) => {
    const invalid = await createDashboardBackup(destination, { source });
    await damage({
      directory: invalid.path,
      projectFile: path.join(invalid.path, productionFile),
    });
    const sentinel = path.join(path.dirname(target), "outside.json");
    await mkdir(path.dirname(sentinel));
    await writeFile(sentinel, "keep other data");

    const result = restore(invalid.path);

    expect(result.status, result.stderr).toBe(1);
    await expect(stat(target)).rejects.toMatchObject({ code: "ENOENT" });
    expect(await readFile(sentinel, "utf8")).toBe("keep other data");
    expect(await listVerifiedDashboardBackups(destination)).toEqual([backup]);
  },
);
