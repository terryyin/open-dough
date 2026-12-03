import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { on } from "node:events";
import {
  mkdir,
  mkdtemp,
  readdir,
  realpath,
  rename,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, onTestFinished, test } from "vitest";
import {
  createDashboardBackup,
  listVerifiedDashboardBackups,
} from "../../server/dashboardBackup.ts";
import { machineDashboardDirectory } from "../../server/machineHome.ts";
import {
  dashboardBackupDestinationEndpoint,
  dashboardBackupEndpoint,
  dashboardBackupNowEndpoint,
  dashboardBackupSetting,
} from "../../src/dashboardBackupSetting.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";

const clockProcess = fileURLToPath(
  new URL("../support/dashboardBackupClockProcess.ts", import.meta.url),
);
const day = 24 * 60 * 60 * 1000;
const firstDay = Date.parse("2026-12-01T10:00:00.000Z");

type ServerMessage = { origin: string } | { checked: number };

async function startDashboard(home: string, now: number, signal: AbortSignal) {
  const child = fork(clockProcess, [String(now)], {
    env: { ...process.env, HOME: home },
    execArgv: [
      "--experimental-transform-types",
      "--disable-warning=ExperimentalWarning",
    ],
    signal,
  });
  const exited = new Promise<number | null>((resolve) =>
    child.once("exit", resolve),
  );
  const messages = on(child, "message", { signal, close: ["exit"] });
  async function nextMessage() {
    const next: IteratorResult<unknown[]> = await messages.next();
    assert(!next.done, "The dashboard process exited before answering.");
    return next.value[0] as ServerMessage;
  }
  let origin: string | undefined;
  let delay: number | undefined;
  while (origin === undefined || delay === undefined) {
    const message = await nextMessage();
    if ("origin" in message) origin = message.origin;
    if ("checked" in message) delay = message.checked;
  }
  return {
    origin,
    async checkAt(at: number) {
      child.send(at);
      const message = await nextMessage();
      assert("checked" in message);
      return message.checked;
    },
    async close() {
      if (child.connected) child.disconnect();
      assert.equal(await exited, 0);
    },
  };
}

type Dashboard = Awaited<ReturnType<typeof startDashboard>>;

async function settings(
  dashboard: Dashboard,
  endpoint = dashboardBackupEndpoint,
  body?: object,
) {
  const response = await rawRequest({
    url: dashboard.origin + endpoint,
    method: body ? "POST" : "GET",
    headers: { Origin: dashboard.origin, "Content-Type": "application/json" },
    ...(body && { body: JSON.stringify(body) }),
  });
  assert.equal(response.status, 200, response.body);
  return dashboardBackupSetting.parse(JSON.parse(response.body));
}

async function privateMachine(signal: AbortSignal) {
  const home = await realpath(
    await mkdtemp(path.join(tmpdir(), "dough-backup-schedule-")),
  );
  const destination = path.join(home, "private-backups");
  await mkdir(destination, { mode: 0o700 });
  const dashboards: Dashboard[] = [];
  onTestFinished(async () => {
    try {
      await Promise.all(dashboards.map((dashboard) => dashboard.close()));
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  });
  return {
    home,
    destination,
    async start(at: number) {
      const dashboard = await startDashboard(home, at, signal);
      dashboards.push(dashboard);
      return dashboard;
    },
  };
}

test("starts and shuts down without creating backup state when no destination is configured", async ({
  signal,
}) => {
  const machine = await privateMachine(signal);
  const dashboard = await machine.start(firstDay);
  expect(await settings(dashboard)).toEqual({ destination: null });
  const files = await readdir(machineDashboardDirectory(machine.home));
  expect(files.filter((name) => name.startsWith("backup-"))).toEqual([]);
  await dashboard.close();
});

test("a manual backup postpones the daily backup and two restarting servers publish one catch-up", async ({
  signal,
}) => {
  const machine = await privateMachine(signal);
  const dashboard = await machine.start(firstDay);
  await settings(dashboard, dashboardBackupDestinationEndpoint, {
    destination: machine.destination,
  });
  const manual = (await settings(dashboard, dashboardBackupNowEndpoint, {}))
    .latest;
  assert(manual);
  const due = Date.parse(manual.capturedAt) + day;
  await dashboard.checkAt(due - 1);
  expect(await listVerifiedDashboardBackups(machine.destination)).toEqual([
    manual,
  ]);
  await dashboard.close();

  const [first, second] = await Promise.all([
    machine.start(due),
    machine.start(due),
  ]);
  const backups = await listVerifiedDashboardBackups(machine.destination);
  expect(backups).toHaveLength(2);
  expect(backups[0]?.capturedAt).toBe(new Date(due).toISOString());
  expect(backups[1]).toEqual(manual);
  expect((await settings(first)).latest).toEqual(backups[0]);
  expect((await settings(second)).latest).toEqual(backups[0]);
});

test("shows a failed due backup alongside the prior copy, then recovers when the destination returns", async ({
  signal,
}) => {
  const machine = await privateMachine(signal);
  const dashboard = await machine.start(firstDay);
  await settings(dashboard, dashboardBackupDestinationEndpoint, {
    destination: machine.destination,
  });
  await dashboard.checkAt(firstDay);
  const previous = (await settings(dashboard)).latest;
  assert(previous);
  const detached = `${machine.destination}-detached`;
  await rename(machine.destination, detached);

  const retry = await dashboard.checkAt(firstDay + day);
  const failed = await settings(dashboard);
  expect(failed.latest).toEqual(previous);
  expect(failed.problem).toContain("Backup destination is unavailable");
  await expect(readdir(machine.destination)).rejects.toMatchObject({
    code: "ENOENT",
  });
  expect(await listVerifiedDashboardBackups(detached)).toHaveLength(1);
  expect(retry).toBeGreaterThan(0);
  expect(retry).toBeLessThan(day);

  await rename(detached, machine.destination);
  await dashboard.checkAt(firstDay + day + retry);
  const recovered = await settings(dashboard);
  expect(recovered.problem).toBeUndefined();
  expect(recovered.latest?.path).not.toBe(previous.path);
  expect(await listVerifiedDashboardBackups(machine.destination)).toEqual([
    recovered.latest,
    previous,
  ]);
});

test("after a destination change, adopts a recent verified copy even if its status write was missed", async ({
  signal,
}) => {
  const machine = await privateMachine(signal);
  const dashboard = await machine.start(firstDay);
  await settings(dashboard, dashboardBackupDestinationEndpoint, {
    destination: machine.destination,
  });
  await dashboard.checkAt(firstDay);
  const previous = (await settings(dashboard)).latest;
  assert(previous);

  const other = path.join(machine.home, "other-backups");
  await mkdir(other, { mode: 0o700 });
  await settings(dashboard, dashboardBackupDestinationEndpoint, {
    destination: other,
  });
  // A publication whose process did not get to save the settings summary.
  const published = await createDashboardBackup(other, {
    source: machineDashboardDirectory(machine.home),
    now: () => new Date(firstDay + 1),
  });
  await dashboard.checkAt(firstDay + 2);
  expect(await listVerifiedDashboardBackups(other)).toEqual([published]);
  expect((await settings(dashboard)).latest).toEqual(published);
  expect(await listVerifiedDashboardBackups(machine.destination)).toEqual([
    previous,
  ]);
});
