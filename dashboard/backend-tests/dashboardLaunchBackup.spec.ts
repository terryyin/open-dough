import { execFile } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readdir,
  realpath,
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
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  createDashboardBackup,
  listVerifiedDashboardBackups,
} from "../server/dashboardBackup.ts";
import { readLaunchHistory } from "../server/launchHistory.ts";
import {
  readStoredRecords,
  replaceRecords,
} from "../server/launchRecordDocument.ts";
import { machineDashboardDirectory } from "../server/machineHome.ts";
import {
  retainedLaunchEnds,
  retainedUsageTasks,
} from "../server/retainedUsageTasks.ts";
import {
  keepLaunchStore,
  launchStoreFile,
} from "../test-support/support/launchStore.ts";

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

const restoreCommand = fileURLToPath(
  new URL("../../scripts/restore-dashboard.mjs", import.meta.url),
);
const run = promisify(execFile);
const project = makeMe.aPublishedSource.openDough.please();
const story = {
  source: project.id,
  identity: "SEED-1#retained",
  title: "Retained launch",
};
let scratch: string;
let home: string;
let restoredHome: string;
let source: string;
let destination: string;

beforeEach(async () => {
  // Capture resolves the data directory, so observe the same pathname on
  // machines where the temporary directory has a filesystem alias.
  scratch = await realpath(
    await mkdtemp(path.join(tmpdir(), "dough-launch-backup-")),
  );
  home = path.join(scratch, "source");
  restoredHome = path.join(scratch, "restored");
  source = machineDashboardDirectory(home);
  destination = path.join(scratch, "backups");
  vi.stubEnv("HOME", home);
});

afterEach(async () => {
  contention.wait = undefined;
  vi.unstubAllEnvs();
  await rm(scratch, { recursive: true, force: true });
});

function agedLaunch() {
  const doneAt = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
  return makeMe.aLaunchRecord
    .executing(story)
    .inCodexSession({ sessionId: "aged-launch" })
    .launchedAt(doneAt)
    .completedWith({ receivedAt: doneAt, message: "Preserved outcome" })
    .markedDoneAt(doneAt)
    .please();
}

function restore(archive: string) {
  return run(process.execPath, [restoreCommand, archive], {
    env: { ...process.env, HOME: restoredHome },
  });
}

function gate() {
  let release: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait, release };
}

test("recovers the aged launch outcome once when capture contends with the history move", async ({
  signal,
}) => {
  const aged = agedLaunch();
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
  const captured = await backup;
  await restore(captured.path);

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
  const restoredTasks = (await retainedUsageTasks(restoredHome)).filter(
    (task) => task.sessionId === aged.session.sessionId,
  );
  expect(restoredTasks).toHaveLength(1);
  const [task] = restoredTasks;
  if (task === undefined) throw new Error("Expected the retained launch task.");
  const ends = await retainedLaunchEnds(restoredHome);
  expect(ends.get(task.id)).toEqual({
    outcome: { kind: "reported-complete", at: aged.doneAt, attention: true },
    doneAt: aged.doneAt,
  });
  await expect(stat(path.join(restoredHome, ".codex"))).rejects.toMatchObject({
    code: "ENOENT",
  });

  const month = captured.contents.find((file) =>
    file.startsWith("launch-history/"),
  );
  expect(month).toBeDefined();
  if (month === undefined)
    throw new Error("Expected a captured launch history month.");
  for (const directory of [
    captured.path,
    machineDashboardDirectory(restoredHome),
  ]) {
    expect(
      (await stat(path.join(directory, path.dirname(month)))).mode & 0o777,
    ).toBe(0o700);
    expect((await stat(path.join(directory, month))).mode & 0o777).toBe(0o600);
  }
});

test("keeps the completed session without restoring pending launch operations", async () => {
  const launch = makeMe.aLaunchRecord
    .executing(story)
    .completedWith({})
    .please();
  const creation = makeMe.aCreationRecord
    .adHoc({
      title: "Pending launch",
      instruction: "Inspect the source",
      host: "codex",
    })
    .unresolved({
      workspace: "/saved/workspace",
      endpoint: "unix:///saved.sock",
    })
    .please();
  keepLaunchStore(home, { [project.id]: [launch, creation] });
  await mkdir(path.join(source, "reporting"));
  await Promise.all([
    writeFile(
      path.join(source, "reporting", "dashboard-completion.mjs"),
      "saved script",
    ),
    writeFile(path.join(source, "launch-attempts.json"), "pending attempt"),
    writeFile(path.join(source, "execution-starts.json"), "pending start"),
    writeFile(
      path.join(source, "ready-session-handoffs.json"),
      "pending handoff",
    ),
  ]);

  const backup = await createDashboardBackup(destination, { source });
  await restore(backup.path);
  expect(await readStoredRecords(restoredHome)).toEqual({
    kind: "document",
    document: { [project.id]: [launch] },
  });
  expect(await readdir(machineDashboardDirectory(restoredHome))).toEqual([
    "agent-launches.json",
  ]);
});

test("refuses a linked history directory even when it contains the original bytes", async () => {
  keepLaunchStore(home, { [project.id]: [agedLaunch()] });
  await replaceRecords((kept) => kept);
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
