// The terminal theme chosen in System settings, a machine setting file
// (`./machineSettingFile.ts`); no file means the default theme. It is not a
// secret.
import { z } from "zod";
import {
  isTerminalThemeId,
  type TerminalThemeId,
} from "../src/terminalThemes.ts";
import { machineDashboardPath } from "./machineHome.ts";
import { terminalThemeDocument } from "./durableDashboardDocuments.ts";
import {
  readMachineSetting,
  saveMachineSetting,
  type MachineSettingFile,
} from "./machineSettingFile.ts";

export class TerminalThemeProblem extends Error {}

export function terminalThemeFile(): string {
  return machineDashboardPath(terminalThemeDocument);
}

const settingFile: MachineSettingFile<
  TerminalThemeId,
  { theme: TerminalThemeId }
> = {
  file: terminalThemeFile,
  schema: z
    .object({ theme: z.custom<TerminalThemeId>(isTerminalThemeId) })
    .transform(({ theme }) => theme),
  absent: "default",
  problem: TerminalThemeProblem,
  unreadable:
    "The saved terminal theme could not be read. Check its file permissions and retry, or choose a theme to replace it.",
  unknown:
    "The saved terminal theme is not one this dashboard knows. Choose a theme to replace it.",
  unsaved:
    "The terminal theme could not be saved. Check the dashboard folder permissions and retry; the previous theme was kept.",
};

export function readTerminalTheme(): TerminalThemeId {
  return readMachineSetting(settingFile);
}

export function saveTerminalTheme(theme: TerminalThemeId): void {
  saveMachineSetting(settingFile, { theme });
}
