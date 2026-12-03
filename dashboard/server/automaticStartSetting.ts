// The automatic start setting (`../src/automaticStartSetting.ts`), a machine
// setting file (`./machineSettingFile.ts`) beside the feedback maintenance
// setting. No file means on.
import {
  automaticStartSettingSchema,
  type AutomaticStartSetting,
} from "../src/automaticStartSetting.ts";
import { machineDashboardPath } from "./machineHome.ts";
import { automaticStartDocument } from "./durableDashboardDocuments.ts";
import {
  readMachineSetting,
  saveMachineSetting,
  type MachineSettingFile,
} from "./machineSettingFile.ts";

export class AutomaticStartSettingProblem extends Error {}

const automaticStartFile: MachineSettingFile<
  AutomaticStartSetting,
  AutomaticStartSetting
> = {
  file: () => machineDashboardPath(automaticStartDocument),
  schema: automaticStartSettingSchema,
  absent: { enabled: true },
  problem: AutomaticStartSettingProblem,
  unreadable:
    "The saved automatic start setting could not be read. Check its file permissions, or turn automatic starts on or off to replace it.",
  unknown:
    "The saved automatic start setting is not one this dashboard knows. Turn automatic starts on or off to replace it.",
  unsaved:
    "The automatic start setting could not be saved. Check the dashboard folder permissions and retry; the previous setting was kept.",
};

export function readAutomaticStartSetting(): AutomaticStartSetting {
  return readMachineSetting(automaticStartFile);
}

export function saveAutomaticStartSetting(
  setting: AutomaticStartSetting,
): void {
  saveMachineSetting(automaticStartFile, setting);
}
