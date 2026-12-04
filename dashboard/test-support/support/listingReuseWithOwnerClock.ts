// Starts the actual GitHub request owner with a fixture-controlled Date
// before the read boundary connects. Node's process timers still run normally.
// For a cooldown, step this clock and check the upstream call count on each
// side of the advance.
import { mkdtempSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fixtureTeardown } from "../../../Distribution/tests/skills/dough-execute-plan/fixture-teardown-test-fixtures.mjs";
import {
  EndpointBinding,
  standingRecord,
} from "../../../Distribution/src/skills/dough-execute-plan/scripts/github-request-owner-endpoint.mjs";
import {
  endFakeGh,
  fakeGhEnv,
  installFakeGh,
  type FakeGhTransport,
} from "./fakeGh.ts";
import type { FakeGitHub } from "./fakeGitHub.ts";
import { endGroup, spawnGroupLeader } from "./processGroup.ts";
import { waitUntil } from "./waitUntil.ts";

const ownerEntry = fileURLToPath(
  new URL(
    "../../../Distribution/src/skills/dough-execute-plan/scripts/github-request-owner.mjs",
    import.meta.url,
  ),
);

function ownerClock(folder: string) {
  const instant = path.join(folder, "owner-time");
  const preload = path.join(folder, "owner-clock.mjs");
  let now = Date.now();
  const set = (value: string) => {
    const draft = `${instant}.next`;
    writeFileSync(draft, value);
    renameSync(draft, instant);
  };
  set(String(now));
  writeFileSync(
    preload,
    `import { readFileSync } from 'node:fs';
const OriginalDate = Date;
globalThis.Date = class extends OriginalDate {
  constructor(...args) { super(...(args.length ? args : [Date.now()])); }
  static now() {
    const instant = readFileSync(${JSON.stringify(instant)}, 'utf8');
    return instant === '' ? OriginalDate.now() : Number(instant);
  }
};`,
  );
  return {
    preload,
    now: () => now,
    advance: (milliseconds: number) => {
      now += milliseconds;
      set(String(now));
    },
    restore: () => {
      set("");
    },
  };
}

type Lifetime = ReturnType<typeof fixtureTeardown>;

// Runs `start` in a folder of its own and adds `close`, which ends, last
// first, whatever `start` deferred on its lifetime and removes the folder. A
// start that fails is closed the same way before its error is thrown.
async function closable<T extends object>(
  start: (folder: string, lifetime: Lifetime) => Promise<T>,
) {
  const folder = mkdtempSync(path.join(tmpdir(), "dough-owner-clock-"));
  const lifetime = fixtureTeardown(folder);
  try {
    return {
      ...(await start(folder, lifetime)),
      close: () => lifetime.cleanup(),
    };
  } catch (error) {
    try {
      await lifetime.cleanup();
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Could not start the owner clock fixture",
        { cause: cleanupError },
      );
    }
    throw error;
  }
}

// The owner standing at its own endpoint under `folder`, asking `github`
// through its own synthetic `gh`, before any consumer connects.
async function startOwner(
  folder: string,
  lifetime: Lifetime,
  github: FakeGitHub,
  transport: FakeGhTransport,
) {
  const gh = installFakeGh(folder, { transport });
  lifetime.defer(() => endFakeGh(gh));
  const env = { ...process.env, ...fakeGhEnv(gh, github.url) };
  // The production owner starts without NODE_OPTIONS; its preload is the
  // explicit --import below.
  delete env["NODE_OPTIONS"];
  const directory = await new EndpointBinding(env).directory();
  const clock = ownerClock(folder);
  const owner = spawnGroupLeader(
    process.execPath,
    ["--import", clock.preload, ownerEntry, directory, "60000"],
    { cwd: directory, env },
  );
  lifetime.defer(() => endGroup(owner));
  lifetime.defer(clock.restore);
  owner.stdout.resume();
  let stderr = "";
  owner.stderr.on("data", (chunk: Buffer) => {
    stderr += chunk.toString("utf8");
  });
  let spawnError: Error | undefined;
  owner.once("error", (error) => {
    spawnError = error;
  });
  const ownerPid = owner.pid;
  const standingOwnerPid = () => standingRecord(directory)?.pid;
  const standing = () =>
    ownerPid !== undefined && standingOwnerPid() === ownerPid;
  await waitUntil(
    () =>
      standing() ||
      spawnError !== undefined ||
      owner.exitCode !== null ||
      owner.signalCode !== null,
    { timeoutMs: 5_000 },
  );
  if (!standing()) {
    throw new Error(
      `The clock-controlled request owner did not start: ${stderr}`,
      { cause: spawnError },
    );
  }
  return {
    gh,
    // What points a dashboard server at this owner and its `gh`.
    wiring: { pathPrefix: [gh.binDir], requestOwnerRoot: gh.requestOwnerRoot },
    ownerPid,
    standingOwnerPid,
    // The owner's current time, which stands still until advanced.
    ownerNow: clock.now,
    advanceOwnerClock: clock.advance,
  };
}

// Starts one clock-controlled owner. Consumers can connect through `wiring`
// or use its exact synthetic `gh` environment.
export function requestOwnerWithClock(
  github: FakeGitHub,
  transport: FakeGhTransport = "in-process",
) {
  return closable((folder, lifetime) =>
    startOwner(folder, lifetime, github, transport),
  );
}
