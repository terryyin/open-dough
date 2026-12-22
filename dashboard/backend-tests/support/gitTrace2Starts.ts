// The Git commands a `GIT_TRACE2_EVENT` file recorded, each as its argv
// after `git`, in start order; `successfulOnly` keeps those that exited 0.
import { statSync } from "node:fs";
import { readFile } from "node:fs/promises";

type Trace2Event = {
  readonly event: string;
  readonly sid: string;
  readonly argv?: string[];
  readonly code?: number;
};

export async function gitTrace2Starts(
  file: string,
  successfulOnly = false,
): Promise<string[][]> {
  const events = (await readFile(file, "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as Trace2Event);
  const successful = new Set(
    events
      .filter((event) => event.event === "exit" && event.code === 0)
      .map((event) => event.sid),
  );
  return events.flatMap((event) =>
    event.event === "start" &&
    event.argv &&
    (!successfulOnly || successful.has(event.sid))
      ? [event.argv.slice(1)]
      : [],
  );
}

// The same for a trace Git may not have written yet: it creates the file
// before writing its first event, so a missing or empty file means no command.
export const gitTrace2StartsSoFar = async (
  file: string,
  successfulOnly = false,
): Promise<string[][]> =>
  statSync(file, { throwIfNoEntry: false })?.size
    ? gitTrace2Starts(file, successfulOnly)
    : [];
