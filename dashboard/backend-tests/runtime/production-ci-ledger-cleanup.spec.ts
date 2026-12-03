import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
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
import { expect, onTestFinished, test } from "vitest";
import { followUpStore } from "../../server/ciFollowUpStore.ts";
import { projectConfigurationDocumentName } from "../../server/configuredProjectDocument.ts";
import { stopCursorRunner } from "../../server/hosts/cursor/runnerClient.ts";
import { historyStore } from "../../server/landedCiHistoryStore.ts";
import { machineDashboardDirectory } from "../../server/machineHome.ts";
import { machineJsonLockPath } from "../../server/machineJsonLock.ts";
import { standInCursorRunner } from "../../test-support/support/cursorRunnerStandIn.ts";
import { fsSyncHook } from "../../test-support/support/serverFsHook.ts";
import {
  serverLaunch,
  startOnOwnAddress,
} from "../../test-support/support/serverAddress.ts";

const page = "<h1>Production preview</h1>\n";
const history = { store: historyStore, before: "{ }\n", next: "{}\n" };
const followUps = {
  store: followUpStore,
  before: '{ "landings": {} }\n',
  next: '{"landings":{}}\n',
};

async function disposableHome(configured = true): Promise<string> {
  const home = await mkdtemp(path.join(tmpdir(), "dough-ci-preview-"));
  const runner = configured ? await standInCursorRunner(home) : undefined;
  onTestFinished(async () => {
    try {
      if (runner === undefined) await stopCursorRunner(home);
      else await runner.release();
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  });
  const projects = path.join(
    machineDashboardDirectory(home),
    projectConfigurationDocumentName("production"),
  );
  if (configured) await writeFile(projects, "[]\n");
  const outDir = path.join(home, "assets");
  await mkdir(outDir);
  await writeFile(path.join(outDir, "index.html"), page);
  return home;
}

function temporaryBeside(file: string): string {
  return `${file}.${randomUUID()}.tmp`;
}

async function leaveInterruptedWrite(file: string): Promise<string> {
  const temporary = temporaryBeside(file);
  await writeFile(temporary, '{"partial":');
  return temporary;
}

async function expectGone(file: string): Promise<void> {
  await expect(stat(file)).rejects.toMatchObject({ code: "ENOENT" });
}

async function readPreview(
  home: string,
  env: NodeJS.ProcessEnv = {},
): Promise<string> {
  const outDir = path.join(home, "assets");
  const { spawn } = await serverLaunch(
    {
      mode: "preview",
      port: 0,
      environment: "production",
      prebuilt: outDir,
      buildDir: outDir,
      serverBundle: undefined,
    },
    { ...process.env, ...env, HOME: home },
  );
  const { launched, url } = await startOnOwnAddress(
    0,
    spawn,
    "The production preview did not start",
  );
  try {
    const response = await fetch(url);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe(page);
  } finally {
    await launched.stop();
  }
  return launched.output();
}

async function holdLegacyReplacement(
  file: string,
  temporary: string,
  next: string,
): Promise<() => Promise<void>> {
  const lockModule = new URL(
    "../../server/machineJsonLock.ts",
    import.meta.url,
  );
  const child = spawn(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import { once } from 'node:events';
import { rename, writeFile } from 'node:fs/promises';
import { acquireWriteLock, machineJsonLockPath, releaseWriteLock } from ${JSON.stringify(lockModule.href)};
const [file, temporary, next] = process.argv.slice(1);
const lock = machineJsonLockPath(file);
await acquireWriteLock(lock);
try {
  await writeFile(temporary, next);
  const resume = once(process, 'message');
  process.send('closed');
  await resume;
  await rename(temporary, file);
} finally {
  releaseWriteLock(lock);
}
process.disconnect();`,
      file,
      temporary,
      next,
    ],
    { stdio: ["ignore", "ignore", "inherit", "ipc"] },
  );
  const exited = once(child, "exit");
  onTestFinished(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await exited;
  });
  await Promise.race([
    once(child, "message"),
    exited.then(([code]) => {
      throw new Error(
        `Legacy writer exited before closing its temporary (${String(code)})`,
      );
    }),
  ]);
  return async () => {
    child.send("rename");
    expect(await exited).toEqual([0, null]);
  };
}

test("production preview reclaims both ledgers' interrupted writes and preserves their documents", async () => {
  const home = await disposableHome();
  const historyFile = history.store(home).file;
  const followUpFile = followUps.store(home).file;
  await writeFile(historyFile, history.before);
  await writeFile(followUpFile, followUps.before);
  const historyTemporary = await leaveInterruptedWrite(historyFile);
  const followUpTemporary = await leaveInterruptedWrite(followUpFile);
  const manual = `${historyFile}.manual.tmp`;
  const unreadable = `${followUpFile}.unreadable`;
  await writeFile(manual, "manual backup");
  await writeFile(unreadable, "unreadable predecessor");

  await readPreview(home);

  await expectGone(historyTemporary);
  await expectGone(followUpTemporary);
  expect(await readFile(historyFile, "utf8")).toBe(history.before);
  expect(await readFile(followUpFile, "utf8")).toBe(followUps.before);
  expect(await readFile(manual, "utf8")).toBe("manual backup");
  expect(await readFile(unreadable, "utf8")).toBe("unreadable predecessor");
});

type Ledger = typeof history | typeof followUps;

async function expectPreviewToDefer(busy: Ledger, idle: Ledger) {
  const home = await disposableHome();
  const busyFile = busy.store(home).file;
  const idleFile = idle.store(home).file;
  await writeFile(busyFile, busy.before);
  const abandoned = await leaveInterruptedWrite(busyFile);
  const idleTemporary = await leaveInterruptedWrite(idleFile);
  const active = temporaryBeside(busyFile);
  const publish = await holdLegacyReplacement(busyFile, active, busy.next);

  await readPreview(home);

  expect(await readFile(active, "utf8")).toBe(busy.next);
  expect(await readFile(busyFile, "utf8")).toBe(busy.before);
  expect(await readFile(abandoned, "utf8")).toBe('{"partial":');
  await expectGone(idleTemporary);

  await publish();
  expect(await readFile(busyFile, "utf8")).toBe(busy.next);
  await readPreview(home);
  await expectGone(abandoned);
  expect(await readFile(busyFile, "utf8")).toBe(busy.next);
}

test("preview defers the busy history ledger and retries after the writer publishes", () =>
  expectPreviewToDefer(history, followUps));

test("preview defers the busy follow-up ledger and retries after the writer publishes", () =>
  expectPreviewToDefer(followUps, history));

test("preview reports a refused ledger lock and still cleans the other ledger", async () => {
  const home = await disposableHome();
  const historyFile = history.store(home).file;
  const locked = machineJsonLockPath(historyFile);
  const historyTemporary = await leaveInterruptedWrite(historyFile);
  const followUpTemporary = await leaveInterruptedWrite(
    followUps.store(home).file,
  );
  const refusal = "EACCES: ledger lock denied";
  const fault = fsSyncHook(
    path.join(home, "refuse-lock.mjs"),
    "mkdirSync",
    `(file, ...options) => {
      if (file === ${JSON.stringify(locked)}) {
        throw Object.assign(new Error(${JSON.stringify(refusal)}), { code: 'EACCES' });
      }
      return original(file, ...options);
    }`,
  );

  const output = await readPreview(home, fault);

  expect(output).toContain(`at ${locked}: Error: ${refusal}`);
  expect(await readFile(historyTemporary, "utf8")).toBe('{"partial":');
  await expectGone(followUpTemporary);
});

test("production preview serves when the dashboard directory did not exist", async () => {
  const home = await disposableHome(false);
  await expectGone(machineDashboardDirectory(home));

  const output = await readPreview(home);

  expect(output).not.toContain(
    "Could not clean up interrupted machine JSON replacements",
  );
});
