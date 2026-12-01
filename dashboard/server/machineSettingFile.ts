// One System settings choice kept in its own JSON file under this machine's
// home (`./machineHome.ts`) so dev and preview share it. Read afresh for every
// use: no file answers the setting's default, and a read never writes, so an
// unreadable or unknown file stays as it is until a save replaces it. A save
// replaces the file atomically (`./fileReplacement.ts`). Each failure throws
// the setting's own problem with the setting's own message.
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ZodType } from "zod";
import { replaceFile } from "./fileReplacement.ts";

export type MachineSettingFile<Answer, Stored> = {
  readonly file: () => string;
  // What the file must hold, and the answer a read gives for it.
  readonly schema: ZodType<Answer, Stored>;
  readonly absent: Answer;
  readonly problem: new (message: string) => Error;
  readonly unreadable: string;
  readonly unknown: string;
  readonly unsaved: string;
  readonly mode?: number;
};

export function readMachineSetting<Answer, Stored>(
  setting: MachineSettingFile<Answer, Stored>,
): Answer {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(setting.file(), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT")
      return setting.absent;
    throw new setting.problem(setting.unreadable);
  }
  const stored = setting.schema.safeParse(value);
  if (!stored.success) throw new setting.problem(setting.unknown);
  return stored.data;
}

export function saveMachineSetting<Answer, Stored>(
  setting: MachineSettingFile<Answer, Stored>,
  stored: Stored,
): void {
  const file = setting.file();
  try {
    mkdirSync(path.dirname(file), { recursive: true });
    replaceFile(file, `${JSON.stringify(stored)}\n`, setting.mode);
  } catch {
    throw new setting.problem(setting.unsaved);
  }
}
