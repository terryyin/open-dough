import type { IncomingMessage } from "node:http";
import { z } from "zod";
import {
  dashboardBackupDestinationEndpoint,
  dashboardBackupEndpoint,
  dashboardBackupNowEndpoint,
  type DashboardBackupSetting,
} from "../src/dashboardBackupSetting.ts";
import {
  readDashboardBackupSettings,
  runConfiguredDashboardBackup,
  saveDashboardBackupDestination,
} from "./dashboardBackupSettings.ts";
import { jsonBody } from "./jsonRequestBody.ts";
import { localJsonEndpoints } from "./localJsonEndpoints.ts";
import { RefusedRequest } from "./localOrigin.ts";

const destinationInput = z.strictObject({
  destination: z.string().trim().min(1),
});

async function answer(
  req: IncomingMessage,
  pathname: string,
  signal: AbortSignal,
): Promise<DashboardBackupSetting> {
  if (pathname === dashboardBackupEndpoint) {
    if (req.method !== "GET")
      throw new RefusedRequest(405, "Only GET is accepted.");
    return readDashboardBackupSettings();
  }
  if (req.method !== "POST")
    throw new RefusedRequest(405, "Only POST is accepted.");
  if (pathname === dashboardBackupDestinationEndpoint) {
    const input = destinationInput.safeParse(await jsonBody(req, signal));
    if (!input.success)
      throw new RefusedRequest(400, "Enter a backup destination.");
    signal.throwIfAborted();
    return saveDashboardBackupDestination(input.data.destination);
  }
  signal.throwIfAborted();
  return runConfiguredDashboardBackup();
}

export const installDashboardBackupMiddleware = localJsonEndpoints(
  [
    dashboardBackupEndpoint,
    dashboardBackupDestinationEndpoint,
    dashboardBackupNowEndpoint,
  ],
  answer,
  (error) => ({
    status: 503,
    body: {
      error:
        error instanceof Error
          ? error.message
          : "Backup settings are unavailable.",
    },
  }),
);
