import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { repeatLedgerFacts } from "../../Distribution/tests/support/ciFollowUpLedgerFacts.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  registerFollowUpReceipt,
  spendRepeat,
} from "../server/ciFollowUpAdmission.ts";
import { followUpKey, readFollowUps } from "../server/ciFollowUpStore.ts";
import {
  createDashboardBackup,
  listVerifiedDashboardBackups,
  type VerifiedDashboardBackup,
} from "../server/dashboardBackup.ts";
import { restoreDashboardBackup } from "../server/dashboardRestore.ts";
import { readLaunchHistory } from "../server/launchHistory.ts";
import {
  readStoredRecords,
  replaceRecords,
} from "../server/launchRecordDocument.ts";
import { machineDashboardDirectory } from "../server/machineHome.ts";
import { openAICredentialFile } from "../server/openAICredential.ts";
import {
  configuredProjects,
  mountProjectConfiguration,
  projectConfigurationFile,
} from "../server/projectConfiguration.ts";
import { retainedUsageTasks } from "../server/retainedUsageTasks.ts";
import { machineStoryNotesFile, storyNotes } from "../server/storyNotes.ts";
import {
  readTerminalTheme,
  saveTerminalTheme,
} from "../server/terminalTheme.ts";
import {
  readUsageHistory,
  taskUsage,
  usageHistoryFile,
  writeUsageHistory,
} from "../server/usageHistory.ts";
import {
  keepLaunchStore,
  launchStoreFile,
} from "../test-support/support/launchStore.ts";
import {
  pagesOf,
  writePagedStore,
} from "../test-support/usage-history/earlierStores.ts";

const contention = vi.hoisted(() => ({
  wait: undefined as { lock: string; reached: () => void } | undefined,
}));

// Observe the failed attempt to take the writer's real directory lock. The
// filesystem, lock error, and retry are left with their production owners.
vi.mock(import("node:fs"), async (original) => {
  const fs = await original();
  return {
    ...fs,
    mkdirSync: (directory, options) => {
      try {
        return fs.mkdirSync(directory, options);
      } catch (error) {
        const wait = contention.wait;
        if (
          wait &&
          wait.lock === directory &&
          (error as NodeJS.ErrnoException).code === "EEXIST"
        )
          wait.reached();
        throw error;
      }
    },
  };
});

const project = makeMe.aPublishedSource.openDough.please();
const story = { source: project.id, identity: "SEED-1#kept", title: "Kept" };
const agedAt = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
let scratch: string;
let home: string;
let restoredHome: string;
let source: string;
let destination: string;

beforeEach(async () => {
  // Capture resolves the data directory, so observe the same pathname on
  // machines where the temporary directory has a filesystem alias.
  scratch = await realpath(await mkdtemp(path.join(tmpdir(), "dough-backup-")));
  home = path.join(scratch, "source");
  restoredHome = path.join(scratch, "restored");
  source = machineDashboardDirectory(home);
  destination = path.join(scratch, "backups");
  await mkdir(source, { recursive: true });
  await mkdir(destination);
  vi.stubEnv("HOME", home);
});

afterEach(async () => {
  contention.wait = undefined;
  vi.unstubAllEnvs();
  await rm(scratch, { recursive: true, force: true });
});

async function restoreFrom(backup: VerifiedDashboardBackup) {
  vi.stubEnv("HOME", restoredHome);
  await restoreDashboardBackup(backup.path);
}

function agedLaunch(sessionId: string) {
  return makeMe.aLaunchRecord
    .executing(story)
    .inCodexSession({ sessionId })
    .launchedAt(agedAt)
    .completedWith({ receivedAt: agedAt, message: "Preserved outcome" })
    .markedDoneAt(agedAt)
    .please();
}

// An aged launch moved to monthly history, with its measured usage and a gap.
async function measuredLaunch() {
  keepLaunchStore(home, { [project.id]: [agedLaunch("measured-launch")] });
  await replaceRecords((kept) => kept);
  const [task] = await retainedUsageTasks(home);
  if (!task) throw new Error("Expected a retained launch task.");
  const observation = makeMe.aUsageObservation
    .with({
      sessionId: task.sessionId,
      responseId: "measured-response",
      at: agedAt,
      tokens: { output: 48 },
    })
    .please();
  const association = makeMe.aUsageAssociation
    .with({ observation, task })
    .please();
  const gap = { code: "missing-token-components", taskId: task.id };
  return { task, observation, association, gap };
}

async function expectRestoredUsage({
  task,
  gap,
}: Awaited<ReturnType<typeof measuredLaunch>>) {
  const history = await readUsageHistory(usageHistoryFile(restoredHome));
  expect(taskUsage(history, task.id)).toMatchObject({
    requests: 1,
    tokens: { output: 48 },
  });
  expect(history.gaps).toContainEqual(gap);
}

async function filesBeneath(directory: string): Promise<string[]> {
  const entries = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(directory, path.join(entry.parentPath, entry.name)),
    )
    .sort();
}

async function expectOwnerOnly(directory: string) {
  expect((await stat(directory)).mode & 0o777).toBe(0o700);
  for (const entry of await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  })) {
    const mode = (await stat(path.join(entry.parentPath, entry.name))).mode;
    expect(mode & 0o777).toBe(entry.isDirectory() ? 0o700 : 0o600);
  }
}

function capture(day: number) {
  return createDashboardBackup(destination, {
    source,
    now: () => new Date(Date.UTC(2026, 0, day)),
  });
}

test("restores saved projects, notes and preferences, and nothing operational", async () => {
  const projects = (["development", "production"] as const).map(
    (environment) => {
      const configured = makeMe.aConfiguredProject
        .with({
          id: `${environment}-project`,
          label: `Project for ${environment}`,
          repository: `example/${environment}`,
          localPath: scratch,
        })
        .please();
      writeFileSync(
        projectConfigurationFile(environment),
        JSON.stringify([configured]),
      );
      return [environment, configured] as const;
    },
  );
  const creation = makeMe.aCreationRecord
    .adHoc({ title: "Pending", instruction: "Inspect", host: "codex" })
    .unresolved({ workspace: "/saved", endpoint: "unix:///saved.sock" })
    .please();
  const current = makeMe.aLaunchRecord.executing(story).please();
  keepLaunchStore(home, { [project.id]: [current, creation] });
  const note = makeMe.aStoryNote.withText("Recheck after recovery.").please();
  writeFileSync(
    machineStoryNotesFile(),
    JSON.stringify({ [project.id]: { [story.identity]: [note] } }),
  );
  saveTerminalTheme("solarized-dark");
  const omitted = [
    path.relative(source, openAICredentialFile()),
    "retained-answers/fixture.json",
    "launch-attempts.json",
    "backup-settings.json",
  ];
  for (const relative of omitted) {
    await mkdir(path.dirname(path.join(source, relative)), { recursive: true });
    await writeFile(path.join(source, relative), "sentinel");
  }

  const backup = await createDashboardBackup(destination, { source });
  await restoreFrom(backup);

  expect(await listVerifiedDashboardBackups(destination)).toEqual([backup]);
  const restored = machineDashboardDirectory(restoredHome);
  expect(await filesBeneath(restored)).toEqual(backup.contents.toSorted());
  for (const relative of omitted)
    expect(backup.contents).not.toContain(relative);
  for (const [environment, configured] of projects) {
    const close = mountProjectConfiguration(environment);
    try {
      expect(configuredProjects()).toEqual([configured]);
    } finally {
      close();
    }
  }
  expect(await readStoredRecords(restoredHome)).toEqual({
    kind: "document",
    document: { [project.id]: [current] },
  });
  expect(await storyNotes(machineStoryNotesFile(), project.id)).toEqual({
    kind: "notes",
    notes: { [story.identity]: [note] },
  });
  expect(readTerminalTheme()).toBe("solarized-dark");
});

test("restores an aged launch outcome from monthly history with its current usage, privately", async () => {
  const usage = await measuredLaunch();
  await writeUsageHistory({
    tasks: [usage.task],
    observations: [usage.observation],
    associations: [usage.association],
    gaps: [usage.gap],
  });

  const backup = await createDashboardBackup(destination, { source });
  await restoreFrom(backup);

  expect(
    (await readLaunchHistory(restoredHome)).map(({ record }) => record),
  ).toEqual([agedLaunch("measured-launch")]);
  await expectRestoredUsage(usage);
  await expectOwnerOnly(backup.path);
  await expectOwnerOnly(machineDashboardDirectory(restoredHome));
});

test("restores a paged legacy usage store from only its referenced pages", async () => {
  const gap = { code: "missing-token-components", sessionId: "saved-session" };
  writePagedStore(home, {
    version: 1,
    tasks: {},
    observations: {},
    associations: {},
    gaps: [gap],
  });
  const pages = (await readdir(pagesOf(home))).sort();
  await writeFile(path.join(pagesOf(home), `${"f".repeat(64)}.json`), "[]");

  await restoreFrom(await createDashboardBackup(destination, { source }));

  expect((await readdir(pagesOf(restoredHome))).sort()).toEqual(pages);
  const history = await readUsageHistory(usageHistoryFile(restoredHome));
  expect(history.gaps).toEqual([gap]);
});

function gate() {
  let release: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait, release };
}

test("waits for the launch writer's lock and recovers the aged launch once", async ({
  signal,
}) => {
  const aged = agedLaunch("aged-launch");
  const current = makeMe.aLaunchRecord
    .executing(story)
    .inCodexSession({ sessionId: "current-launch" })
    .please();
  keepLaunchStore(home, { [project.id]: [aged, current] });
  const writerReady = gate();
  const finishWrite = gate();
  signal.addEventListener("abort", finishWrite.release, { once: true });
  const writing = replaceRecords(async (kept) => {
    writerReady.release();
    await finishWrite.wait;
    return kept;
  });
  await Promise.race([writerReady.wait, writing]);

  const blocked = gate();
  contention.wait = {
    lock: `${launchStoreFile(home)}.lock`,
    reached: blocked.release,
  };
  const backup = createDashboardBackup(destination, { source });
  try {
    await Promise.race([
      blocked.wait,
      backup.then(() => {
        throw new Error(
          "Capture finished before contending for the launch writer's lock.",
        );
      }),
    ]);
  } finally {
    contention.wait = undefined;
    finishWrite.release();
    await Promise.allSettled([writing, backup]);
  }
  await writing;
  await restoreFrom(await backup);

  expect(await readStoredRecords(restoredHome)).toEqual({
    kind: "document",
    document: { [project.id]: [current] },
  });
  expect(await readLaunchHistory(restoredHome)).toEqual([
    {
      project: project.id,
      record: aged,
      leftAt: expect.any(String) as unknown,
      reason: "aged-out",
    },
  ]);
});

test("a restored unspent CI receipt cannot start a repeat", async () => {
  const { landing, request } = repeatLedgerFacts({
    repository: project.repository,
  });
  await registerFollowUpReceipt(project.id, landing);
  const key = followUpKey(project.id, landing);

  await restoreFrom(await createDashboardBackup(destination, { source }));

  expect(await spendRepeat(project.id, landing, request)).toBe(false);
  expect(await readFollowUps()).toMatchObject({
    kind: "document",
    document: { landings: { [key]: { receipts: [landing.receipt] } } },
  });
});

test("a refused publication leaves the previous verified backup listed alone", async () => {
  saveTerminalTheme("light");
  const predecessor = await capture(1);

  await expect(
    createDashboardBackup(destination, {
      source,
      now: () => {
        // The stage already holds the file the archive writes next.
        const stage = readdirSync(destination).find((entry) =>
          entry.startsWith(".unfinished-"),
        );
        if (!stage) throw new Error("The backup stage has not been created.");
        writeFileSync(path.join(destination, stage, "terminal-theme.json"), "");
        return new Date(Date.UTC(2026, 0, 2));
      },
    }),
  ).rejects.toMatchObject({ code: "EEXIST" });

  expect(await readdir(destination)).toEqual([path.basename(predecessor.path)]);
  expect(await listVerifiedDashboardBackups(destination)).toEqual([
    predecessor,
  ]);
});

// Composes an earlier verified copy of `archive` captured on `day`,
// optionally carrying the installation id archives used to record.
async function earlierCopy(
  archive: VerifiedDashboardBackup,
  day: number,
  installationId?: string,
) {
  const capturedAt = new Date(Date.UTC(2026, 0, day)).toISOString();
  const copy = path.join(
    destination,
    `dashboard-backup-${capturedAt.replaceAll(":", "-")}-${randomUUID()}`,
  );
  await cp(archive.path, copy, { recursive: true });
  const manifestFile = path.join(copy, "manifest.json");
  const manifest = JSON.parse(await readFile(manifestFile, "utf8")) as object;
  await writeFile(
    manifestFile,
    JSON.stringify({ ...manifest, capturedAt, installationId }),
  );
}

test("an eighth backup leaves the seven newest, including an archive with a retired owner", async () => {
  saveTerminalTheme("light");
  const first = await capture(1);
  for (let day = 2; day <= 7; day++)
    await earlierCopy(first, day, day === 2 ? randomUUID() : undefined);
  const seven = await listVerifiedDashboardBackups(destination);
  expect(seven).toHaveLength(7);
  const unrelated = path.join(destination, "keep.txt");
  await writeFile(unrelated, "unrelated");

  const eighth = await capture(8);

  expect(await listVerifiedDashboardBackups(destination)).toEqual([
    eighth,
    ...seven.slice(0, 6),
  ]);
  expect(await readFile(unrelated, "utf8")).toBe("unrelated");
});

test("refuses a destination inside the dashboard data directory", async () => {
  const inside = path.join(source, "backups");
  await mkdir(inside);

  await expect(createDashboardBackup(inside, { source })).rejects.toThrow(
    "outside the dashboard data directory",
  );
  expect(await readdir(inside)).toEqual([]);
});
