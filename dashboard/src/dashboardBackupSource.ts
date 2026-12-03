import {
  dashboardBackupDestinationEndpoint,
  dashboardBackupEndpoint,
  dashboardBackupNowEndpoint,
  dashboardBackupSetting,
  type DashboardBackupSetting,
} from "./dashboardBackupSetting.ts";
import { localSettingRequest } from "./localSettingRequest.ts";

export type DashboardBackupSource = {
  readonly read: () => Promise<DashboardBackupSetting>;
  readonly save: (destination: string) => Promise<DashboardBackupSetting>;
  readonly backUpNow: () => Promise<DashboardBackupSetting>;
};

async function backupRequest(
  endpoint: string,
  failure: string,
  body?: object,
): Promise<DashboardBackupSetting> {
  const answer = dashboardBackupSetting.safeParse(
    await localSettingRequest(endpoint, body, failure),
  );
  if (!answer.success) throw new Error(failure);
  return answer.data;
}

export const pageDashboardBackupSource: DashboardBackupSource = {
  read: () =>
    backupRequest(
      dashboardBackupEndpoint,
      "Backup settings could not be read.",
    ),
  save: (destination) =>
    backupRequest(
      dashboardBackupDestinationEndpoint,
      "Backup settings could not be saved.",
      { destination },
    ),
  backUpNow: () =>
    backupRequest(
      dashboardBackupNowEndpoint,
      "The backup could not be completed.",
      {},
    ),
};
