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
  // Answers naming different histories differ under one revision, so a held
  // answer is known by the URL it was asked at too.
  let snapshot:
    { readonly url: string; readonly overview: Snapshot } | undefined;
  const accepted = (
    url: string,
    json: unknown,
  ): MachineSessionsRead | undefined => {
    const answer = machineSessionsReadSchema.safeParse(json);
    if (!answer.success) return undefined;
    if (!("unchanged" in answer.data))
      snapshot =
        answer.data.revision === undefined
          ? undefined
          : { url, overview: json as Snapshot };
    return answer.data;
  };
  return async (
    held: { readonly revision: string | undefined; readonly url: string },
    read: OverviewAnswerRead,
  ): Promise<MachineSessionsRead | undefined> => {
    const { revision, url } = held;
    const base =
      snapshot?.url === url && snapshot.overview.revision === revision
        ? snapshot.overview
        : undefined;
    const json = await read(revision, base !== undefined);
    const changes = machineSessionsChangesSchema.safeParse(json);
    if (!changes.success) return accepted(url, json);
    const whole =
      base === undefined
        ? undefined
        : reconstructedOverview(base, changes.data);
    const answer = whole === undefined ? undefined : accepted(url, whole);
    if (answer !== undefined) return answer;
    snapshot = undefined;
    return accepted(url, await read(undefined, false));
  };
}
