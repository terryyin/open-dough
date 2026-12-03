import { mkdir, realpath } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import {
  dashboardBackupDestinationEndpoint,
  dashboardBackupEndpoint,
  dashboardBackupNowEndpoint,
  dashboardBackupSetting,
} from "../../src/dashboardBackupSetting.ts";
import { installDashboardBackupMiddleware } from "../../server/dashboardBackupBoundary.ts";
import { machineDashboardDirectory } from "../../server/machineHome.ts";
import {
  startInProcessBoundaryHttp,
  type InProcessBoundaryHttp,
} from "../../test-support/support/inProcessBoundaryHttp.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import {
  privateSettingsMachine,
  type PrivateSettingsMachine,
} from "../support/privateSettingsMachine.ts";

let machine: PrivateSettingsMachine;
let server: InProcessBoundaryHttp;
let folder: string;
beforeEach(async () => {
  machine = privateSettingsMachine();
  await mkdir(machineDashboardDirectory(), { recursive: true });
  folder = path.join(await realpath(homedir()), "private-backups");
  await mkdir(folder, { mode: 0o700 });
  server = await startInProcessBoundaryHttp({
    name: "dough-dashboard-backup",
    install: installDashboardBackupMiddleware,
  });
});
afterEach(async () => {
  try {
    await server.closeBoundary();
    await server.closeHttp();
  } finally {
    machine.close();
  }
});

function request(endpoint: string, input?: object, origin = server.origin) {
  return rawRequest({
    url: server.origin + endpoint,
    method: input === undefined ? "GET" : "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    ...(input === undefined ? {} : { body: JSON.stringify(input) }),
  });
}
async function settings(endpoint: string, input?: object) {
  const response = await request(endpoint, input);
  expect(response.status).toBe(200);
  return dashboardBackupSetting.parse(JSON.parse(response.body));
}

test("rejects off-origin changes and a destination inside dashboard data", async () => {
  expect(
    (
      await request(
        dashboardBackupDestinationEndpoint,
        { destination: folder },
        "http://other.example",
      )
    ).status,
  ).toBe(403);
  expect(
    (await request(dashboardBackupNowEndpoint, {}, "http://other.example"))
      .status,
  ).toBe(403);
  const inner = await request(dashboardBackupDestinationEndpoint, {
    destination: machineDashboardDirectory(),
  });
  expect(inner.body).toContain("outside the dashboard data directory");
  expect(await settings(dashboardBackupEndpoint)).toEqual({
    destination: null,
  });
});
