import { execFile } from "node:child_process";
import fs, {
  mkdtemp,
  readdir,
  realpath,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { createDashboardBackup } from "../server/dashboardBackup.ts";
import { replaceRecords } from "../server/launchRecordDocument.ts";
import { machineDashboardDirectory } from "../server/machineHome.ts";
import {
  retainedLaunchEnds,
  retainedUsageTasks,
} from "../server/retainedUsageTasks.ts";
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
  writeLegacyStore,
  writePagedStore,
} from "../test-support/usage-history/earlierStores.ts";

const restoreCommand = fileURLToPath(
  new URL("../../scripts/restore-dashboard.mjs", import.meta.url),
);
const run = promisify(execFile);
const projectId = "open-dough";
const output = 48;
let scratch: string;
let home: string;
let restoredHome: string;
let source: string;
let destination: string;

beforeEach(async () => {
  scratch = await realpath(
    await mkdtemp(path.join(tmpdir(), "dough-usage-backup-")),
  );
  home = path.join(scratch, "source");
  restoredHome = path.join(scratch, "restored");
  source = machineDashboardDirectory(home);
  destination = path.join(scratch, "backups");
  vi.stubEnv("HOME", home);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(scratch, { recursive: true, force: true });
});

async function measuredLaunch() {
  const doneAt = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
  const launch = makeMe.aLaunchRecord
    .executing({ identity: "SEED-1#measured", title: "Measured launch" })
    .inCodexSession({ sessionId: "older-measured-launch" })
    .launchedAt(doneAt)
    .completedWith({ receivedAt: doneAt })
    .markedDoneAt(doneAt)
    .please();
  keepLaunchStore(home, { [projectId]: [launch] });
  await replaceRecords((kept) => kept);
  const [task] = await retainedUsageTasks(home);
  if (!task) throw new Error("Expected a retained launch task.");
  const observation = makeMe.aUsageObservation
    .with({
      sessionId: task.sessionId,
      responseId: "measured-response",
      at: doneAt,
      tokens: { output },
    })
    .please();
  const association = makeMe.aUsageAssociation
    .with({ observation, task })
    .please();
  const gap = { code: "missing-token-components", taskId: task.id };
  return { task, observation, association, gap, doneAt };
}

type MeasuredLaunch = Awaited<ReturnType<typeof measuredLaunch>>;

function legacy({ task, observation, association, gap }: MeasuredLaunch) {
  return {
    version: 1 as const,
    tasks: { [task.id]: task },
    observations: { [observation.id]: observation },
    associations: { [observation.id]: association },
    gaps: [gap],
  };
}

function restore(archive: string) {
  return run(process.execPath, [restoreCommand, archive], {
    env: { ...process.env, HOME: restoredHome },
  });
}

async function expectRestoredUsage(
  archive: string,
  { task, gap, doneAt }: MeasuredLaunch,
) {
  await restore(archive);
  const history = await readUsageHistory(usageHistoryFile(restoredHome));
  expect(taskUsage(history, task.id)).toMatchObject({
    requests: 1,
    tokens: { output },
  });
  expect(history.gaps).toContainEqual(gap);
  expect((await retainedLaunchEnds(restoredHome)).get(task.id)?.doneAt).toBe(
    doneAt,
  );
  await expect(stat(path.join(restoredHome, ".codex"))).rejects.toMatchObject({
    code: "ENOENT",
  });
}

test("restores an older launch's current usage with its gap and no native files", async () => {
  const evidence = await measuredLaunch();
  const { task, observation, association, gap } = evidence;
  await writeUsageHistory({
    tasks: [task],
    observations: [observation],
    associations: [association],
    gaps: [gap],
  });

  const backup = await createDashboardBackup(destination, { source });
  await expectRestoredUsage(backup.path, evidence);
});

test("restores an older launch's legacy whole-document usage with its gap and no native files", async () => {
  const evidence = await measuredLaunch();
  writeLegacyStore(home, legacy(evidence));

  const backup = await createDashboardBackup(destination, { source });
  await expectRestoredUsage(backup.path, evidence);
});

test("restores an older launch's legacy usage from only the referenced pages", async () => {
  const evidence = await measuredLaunch();
  writePagedStore(home, legacy(evidence));
  const pages = (await readdir(pagesOf(home))).sort();
  await writeFile(path.join(pagesOf(home), `${"f".repeat(64)}.json`), "[]");

  const backup = await createDashboardBackup(destination, { source });
  await expectRestoredUsage(backup.path, evidence);
  expect((await readdir(pagesOf(restoredHome))).sort()).toEqual(pages);
});

function gate() {
  let release: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait, release };
}

test("waits for the usage writer to migrate and delete its pages while holding the launch lock", async ({
  signal,
}) => {
  const evidence = await measuredLaunch();
  writePagedStore(home, legacy(evidence));
  const file = usageHistoryFile(home);
  const writerReady = gate();
  const finishWrite = gate();
  const blocked = gate();
  const rename = fs.rename;
  const readFile = fs.readFile;
  const lockOwner = path.join(`${file}.lock`, "owner");
  // Let the real rename proceed as soon as backup waits for the writer's lock.
  fs.rename = async (from, to) => {
    if (to === file) {
      writerReady.release();
      await finishWrite.wait;
    }
    return rename(from, to);
  };
  fs.readFile = new Proxy(readFile, {
    async apply(read, receiver: unknown, args: Parameters<typeof fs.readFile>) {
      const bytes = await read.call(receiver, ...args);
      if (args[0] === lockOwner) blocked.release();
      return bytes;
    },
  });
  syncBuiltinESMExports();
  signal.addEventListener("abort", finishWrite.release, { once: true });
  const writing = writeUsageHistory({}, file);
  let backup: ReturnType<typeof createDashboardBackup> | undefined;
  try {
    await Promise.race([writerReady.wait, writing]);
    backup = createDashboardBackup(destination, { source });
    await Promise.race([
      blocked.wait,
      backup.then(() => {
        throw new Error(
          "Capture finished without waiting for the usage writer.",
        );
      }),
    ]);
    expect((await stat(`${launchStoreFile(home)}.lock`)).isDirectory()).toBe(
      true,
    );
  } finally {
    finishWrite.release();
    await Promise.allSettled([writing, backup]);
    fs.rename = rename;
    fs.readFile = readFile;
    syncBuiltinESMExports();
  }
  await writing;
  await expect(stat(pagesOf(home))).rejects.toMatchObject({ code: "ENOENT" });
  const captured = await backup;
  expect(
    captured.contents.some((entry) => entry.includes("usage.json.pages/")),
  ).toBe(false);
  await expectRestoredUsage(captured.path, evidence);
});
