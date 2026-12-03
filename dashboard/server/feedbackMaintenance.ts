// The feedback-maintenance setting, a machine setting file
// (`./machineSettingFile.ts`). The file holds the On choice (host and
// optional model and effort); no file means Off. It is private to its owner
// (`0600`) because it authorizes sessions no developer asked for; it is a
// plain setting, not a credential. Off removes the file.
import { unlinkSync } from "node:fs";
import {
  feedbackMaintenanceChoiceSchema,
  type FeedbackMaintenanceChoice,
  type FeedbackMaintenanceSetting,
} from "../src/feedbackMaintenanceSetting.ts";
import { machineDashboardPath } from "./machineHome.ts";
import { feedbackMaintenanceDocument } from "./durableDashboardDocuments.ts";
import {
  readMachineSetting,
  saveMachineSetting,
  type MachineSettingFile,
} from "./machineSettingFile.ts";

export class FeedbackMaintenanceProblem extends Error {}

export function feedbackMaintenanceFile(): string {
  return machineDashboardPath(feedbackMaintenanceDocument);
}

const settingFile: MachineSettingFile<
  FeedbackMaintenanceSetting,
  FeedbackMaintenanceChoice
> = {
  file: feedbackMaintenanceFile,
  schema: feedbackMaintenanceChoiceSchema.transform((choice) => ({
    enabled: true as const,
    choice,
  })),
  absent: { enabled: false },
  problem: FeedbackMaintenanceProblem,
  unreadable:
    "The saved feedback maintenance setting could not be read. Check its file permissions, or turn feedback maintenance on or off to replace it.",
  unknown:
    "The saved feedback maintenance setting is not one this dashboard knows, so nothing is authorized. Turn feedback maintenance on or off to replace it.",
  unsaved:
    "The feedback maintenance setting could not be saved. Check the dashboard folder permissions and retry; the previous setting was kept.",
  mode: 0o600,
};

export function readFeedbackMaintenance(): FeedbackMaintenanceSetting {
  return readMachineSetting(settingFile);
}

export function saveFeedbackMaintenance(
  choice: FeedbackMaintenanceChoice,
): void {
  saveMachineSetting(settingFile, choice);
}

export function removeFeedbackMaintenance(): void {
  try {
    unlinkSync(feedbackMaintenanceFile());
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw new FeedbackMaintenanceProblem(
      "Feedback maintenance could not be turned off. Check the dashboard folder permissions and retry; the previous setting was kept.",
    );
  }
}
