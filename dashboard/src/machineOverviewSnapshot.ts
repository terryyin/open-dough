// The overview reader that keeps the last full overview it accepted over
// HTTP, apart from anything the page overlays on it, so that it can name
// itself capable of the overview's changes (`./machineSessionsChanges.ts`)
// beside the held revision and give the page the whole overview those
// changes make of it.

import {
  machineSessionsChangesSchema,
  reconstructedOverview,
} from "./machineSessionsChanges.ts";
import {
  machineSessionsReadSchema,
  type MachineSessionsRead,
} from "./machineSessionsRevision.ts";

type Snapshot = Parameters<typeof reconstructedOverview>[0];

// Reads one overview answer as plain JSON, naming `held` and, when
// `capable`, that a changes answer is welcome.
export type OverviewAnswerRead = (
  held: string | undefined,
  capable: boolean,
) => Promise<unknown>;

export function snapshotOverviewReader() {
  let snapshot: Snapshot | undefined;
  const accepted = (json: unknown): MachineSessionsRead | undefined => {
    const answer = machineSessionsReadSchema.safeParse(json);
    if (!answer.success) return undefined;
    if (!("unchanged" in answer.data))
      snapshot =
        answer.data.revision === undefined ? undefined : (json as Snapshot);
    return answer.data;
  };
  return async (
    held: string | undefined,
    read: OverviewAnswerRead,
  ): Promise<MachineSessionsRead | undefined> => {
    const base = snapshot?.revision === held ? snapshot : undefined;
    const json = await read(held, base !== undefined);
    const changes = machineSessionsChangesSchema.safeParse(json);
    if (!changes.success) return accepted(json);
    const whole =
      base === undefined
        ? undefined
        : reconstructedOverview(base, changes.data);
    const answer = whole === undefined ? undefined : accepted(whole);
    if (answer !== undefined) return answer;
    snapshot = undefined;
    return accepted(await read(undefined, false));
  };
}
