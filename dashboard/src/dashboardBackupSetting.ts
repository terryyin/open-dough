import { z } from "zod";

export const dashboardBackupEndpoint = "/__dashboard-backup";
export const dashboardBackupDestinationEndpoint = `${dashboardBackupEndpoint}/destination`;
export const dashboardBackupNowEndpoint = `${dashboardBackupEndpoint}/now`;

export const dashboardBackupSetting = z.object({
  destination: z.string().nullable(),
  latest: z
    .object({
      path: z.string(),
      capturedAt: z.iso.datetime(),
      contents: z.array(z.string()).readonly(),
      verified: z.literal(true),
    })
    .optional(),
  problem: z.string().optional(),
});

export type DashboardBackupSetting = z.infer<typeof dashboardBackupSetting>;
