import { randomUUID } from "node:crypto";
import type { PathLike } from "node:fs";
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  changeFollowUps,
  followUpKey,
  followUpStore,
} from "../../server/ciFollowUpStore.ts";
import { removeInterruptedCiLedgerWrites } from "../../server/ciLedgerCleanup.ts";
import { historyStore } from "../../server/landedCiHistoryStore.ts";
import { updateProjectHistory } from "../../server/landedCiKeepEvidence.ts";
import { machineJsonLockPath } from "../../server/machineJsonLock.ts";
import {
  leaveMachineJson,
  machineDocumentsRevision,
} from "../../server/machineJsonStore.ts";
import { withRestoredEnv } from "../../test-support/support/testEnv.ts";

const beforeLstat = vi.fn<(file: PathLike) => void | Promise<void>>();
const beforeUnlink = vi.fn<(file: PathLike) => void>();
const beforeMkdirSync = vi.fn<(file: PathLike) => void>();
vi.mock(import("node:fs"), async (original) => {
  const fs = await original();
  return {
    ...fs,
    mkdirSync: (...args: Parameters<typeof fs.mkdirSync>) => {
      beforeMkdirSync(args[0]);
      return fs.mkdirSync(...args);
    },
  };
});
vi.mock(import("node:fs/promises"), async (original) => {
  const fs = await original();
  const lstatAfterFault = async (...args: Parameters<typeof fs.lstat>) => {
    await beforeLstat(args[0]);
    return fs.lstat(...args);
  };
  return {
    ...fs,
    lstat: lstatAfterFault as typeof fs.lstat,
    unlink: async (file) => {
      beforeUnlink(file);
      await fs.unlink(file);
    },
  };
});

async function openLedger(
  store: (home: string) => { readonly file: string },
  canonical: string,
) {
  const home = await mkdtemp(path.join(tmpdir(), "dough-ci-ledger-write-"));
  onTestFinished(() => rm(home, { recursive: true, force: true }));
  const { file } = store(home);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, canonical);
  return { home, file };
}

function temporaryBeside(file: string) {
  return `${file}.${randomUUID()}.tmp`;
}

async function leaveInterruptedWrite(file: string) {
  const temporary = temporaryBeside(file);
  await writeFile(temporary, '{"partial":');
  return temporary;
}

test("the next landed CI history write removes an interrupted replacement and publishes the update", async () => {
  const source = makeMe.aPublishedSource.openDough.please();
  const previous = "a".repeat(40);
  const landed = "b".repeat(40);
  const history = makeMe.aLandedCiHistory.inTrunkOrder([previous]).please();
  const { home, file } = await openLedger(
    historyStore,
    JSON.stringify({ [source.id]: history }),
  );
  const temporary = await leaveInterruptedWrite(file);

  await updateProjectHistory(
    source.id,
    (current) => ({ ...current, trunkOrder: [previous, landed] }),
    home,
  );

  expect(await readdir(path.dirname(file))).not.toContain(
    path.basename(temporary),
  );
  expect(JSON.parse(await readFile(file, "utf8"))).toMatchObject({
    [source.id]: { trunkOrder: [previous, landed] },
  });
});

test("a follow-up no-op removes only its regular temporary and preserves the document revision", async () => {
  const canonical = '{ "landings": {} }\n';
  const { home, file } = await openLedger(followUpStore, canonical);
  onTestFinished(withRestoredEnv({ HOME: home }));
  const temporary = await leaveInterruptedWrite(file);
  const unrelated = await leaveInterruptedWrite(historyStore(home).file);
  const otherName = `${file}.manual.tmp`;
  const unreadable = `${file}.unreadable`;
  const directory = temporaryBeside(file);
  const link = temporaryBeside(file);
  await writeFile(otherName, "manual backup");
  await writeFile(unreadable, "{ unreadable");
  await mkdir(directory);
  await symlink(unreadable, link);
  const revision = await machineDocumentsRevision();

  await changeFollowUps(() => leaveMachineJson, home);

  expect(await readdir(path.dirname(file))).not.toContain(
    path.basename(temporary),
  );
  expect(await readFile(unrelated, "utf8")).toBe('{"partial":');
  expect(await readFile(otherName, "utf8")).toBe("manual backup");
  expect(await readFile(unreadable, "utf8")).toBe("{ unreadable");
  expect((await lstat(directory)).isDirectory()).toBe(true);
  expect((await lstat(link)).isSymbolicLink()).toBe(true);
  expect(await readFile(file, "utf8")).toBe(canonical);
  expect(await machineDocumentsRevision()).toBe(revision);
});

test("an interrupted replacement that disappears during inspection does not stop cleanup", async () => {
  const { home, file } = await openLedger(followUpStore, '{"landings":{}}');
  const candidates = [
    await leaveInterruptedWrite(file),
    await leaveInterruptedWrite(file),
  ];
  beforeLstat.mockClear();
  beforeLstat.mockImplementationOnce(async (candidate) => {
    await rm(candidate);
  });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  onTestFinished(() => {
    warn.mockRestore();
    beforeLstat.mockReset();
  });

  await changeFollowUps(() => leaveMachineJson, home);

  expect(candidates).toContain(beforeLstat.mock.calls[0]?.[0]);
  const names = await readdir(path.dirname(file));
  for (const candidate of candidates)
    expect(names).not.toContain(path.basename(candidate));
  expect(warn).not.toHaveBeenCalled();
});

test("a temporary that cannot be inspected is diagnosed without stopping other cleanup", async () => {
  const { home, file } = await openLedger(followUpStore, '{"landings":{}}');
  const candidates = [
    await leaveInterruptedWrite(file),
    await leaveInterruptedWrite(file),
  ];
  beforeLstat.mockClear();
  const reason = "Temporary inspection denied";
  beforeLstat.mockImplementationOnce(() => {
    throw Object.assign(new Error(reason), { code: "EACCES" });
  });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  onTestFinished(() => {
    warn.mockRestore();
    beforeLstat.mockReset();
  });

  await changeFollowUps(() => leaveMachineJson, home);

  const names = await readdir(path.dirname(file));
  const left = candidates.filter((name) => names.includes(path.basename(name)));
  const [candidate] = left;
  expect(left).toEqual([beforeLstat.mock.calls[0]?.[0]]);
  expect(warn).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining(candidate ?? ""),
  );
  expect(warn.mock.calls[0]?.[0]).toContain(reason);
});

test("a refused unlink is diagnosed, the write continues, and the next attempt clears the leftover", async () => {
  const { home, file } = await openLedger(followUpStore, '{"landings":{}}');
  const candidates = [
    await leaveInterruptedWrite(file),
    await leaveInterruptedWrite(file),
  ] as const;
  beforeUnlink.mockClear();
  const reason = "Temporary removal denied";
  beforeUnlink.mockImplementationOnce(() => {
    throw Object.assign(new Error(reason), { code: "EACCES" });
  });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  onTestFinished(() => {
    warn.mockRestore();
    beforeUnlink.mockReset();
  });
  const source = makeMe.aPublishedSource.openDough.please();
  const entry = makeMe.aCiFollowUpEntry
    .with({
      project: source.id,
      revision: "c".repeat(40),
      target: source.ref,
      receipts: ["recorded-landing"],
      eligible: true,
    })
    .please();
  const key = followUpKey(source.id, entry);

  await changeFollowUps(
    (current) => ({ landings: { ...current.landings, [key]: entry } }),
    home,
  );

  const left = (await readdir(path.dirname(file)))
    .map((entry) => path.join(path.dirname(file), entry))
    .filter((entry) => candidates.includes(entry));
  const [candidate] = left;
  expect(left).toEqual([beforeUnlink.mock.calls[0]?.[0]]);
  expect(warn).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining(candidate ?? ""),
  );
  expect(warn.mock.calls[0]?.[0]).toContain(reason);
  expect(JSON.parse(await readFile(file, "utf8"))).toMatchObject({
    landings: { [key]: { eligible: true } },
  });

  await changeFollowUps(() => leaveMachineJson, home);

  const names = await readdir(path.dirname(file));
  expect(names).not.toContain(path.basename(candidates[0]));
  expect(names).not.toContain(path.basename(candidates[1]));
});

test("startup cleanup skips a ledger whose writer holds its lock and clears it on the next startup", async () => {
  const canonical = "{ }\n";
  const { home, file } = await openLedger(historyStore, canonical);
  const deferred = await leaveInterruptedWrite(file);
  const other = await leaveInterruptedWrite(followUpStore(home).file);
  const lock = machineJsonLockPath(file);
  await mkdir(lock);

  await removeInterruptedCiLedgerWrites(home);

  expect(await readFile(deferred, "utf8")).toBe('{"partial":');
  expect((await lstat(lock)).isDirectory()).toBe(true);
  expect(await readdir(path.dirname(file))).not.toContain(path.basename(other));

  await rm(lock, { recursive: true });
  await removeInterruptedCiLedgerWrites(home);

  expect(await readdir(path.dirname(file))).not.toContain(
    path.basename(deferred),
  );
  expect(await readFile(file, "utf8")).toBe(canonical);
});

test("startup cleanup diagnoses a refused ledger lock, still cleans the other ledger, and stays quiet without a dashboard directory", async () => {
  const { home, file } = await openLedger(historyStore, "{ }\n");
  const kept = await leaveInterruptedWrite(file);
  const other = await leaveInterruptedWrite(followUpStore(home).file);
  const lock = machineJsonLockPath(file);
  const reason = "ledger lock denied";
  beforeMkdirSync.mockImplementation((candidate) => {
    if (candidate === lock)
      throw Object.assign(new Error(reason), { code: "EACCES" });
  });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  onTestFinished(() => {
    warn.mockRestore();
    beforeMkdirSync.mockReset();
  });

  await removeInterruptedCiLedgerWrites(home);
  await removeInterruptedCiLedgerWrites(path.join(home, "fresh-home"));

  expect(warn).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining(`at ${lock}: Error: ${reason}`),
  );
  expect(await readFile(kept, "utf8")).toBe('{"partial":');
  expect(await readdir(path.dirname(file))).not.toContain(path.basename(other));
});
