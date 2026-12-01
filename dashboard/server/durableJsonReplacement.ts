// Write-ahead operational decisions must survive a process interruption before
// their external side effect. The caller owns locking and temporary cleanup;
// `step` hears each completed step, for a trace.
import { open, rename } from "node:fs/promises";
import path from "node:path";
export async function replaceDurableJson(
  temporary: string,
  file: string,
  text: string,
  step: (step: string) => void = () => undefined,
): Promise<void> {
  const handle = await open(temporary, "w");
  try {
    await handle.writeFile(text);
    await handle.sync();
    step("data fsync");
  } finally {
    await handle.close();
  }
  await rename(temporary, file);
  step("rename");
  const directory = await open(path.dirname(file), "r");
  try {
    await directory.sync();
    step("directory fsync");
  } finally {
    await directory.close();
  }
}
