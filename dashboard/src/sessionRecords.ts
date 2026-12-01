// Merge machine reads with newly launched sessions that the read may predate.
import type { LaunchWithState } from "./agentLaunch.ts";
import { sessionKey } from "./sessionReference.ts";

// The server's records replace what the page knew, except a launch recorded
// after the read was asked, which the answer may not include yet, and any
// session this page changed while the read was on its way.
export function replaced(
  kept: readonly LaunchWithState[],
  known: readonly LaunchWithState[],
  askedAt: number,
  changed: (record: LaunchWithState) => boolean,
): readonly LaunchWithState[] {
  const observed = kept.filter((record) => !changed(record));
  const confirmed = known.filter(changed);
  const sessions = new Set(
    observed.map((record) => sessionKey(record.session)),
  );
  const combined = [
    ...observed,
    ...confirmed,
    ...known.filter(
      (record) =>
        !changed(record) &&
        !sessions.has(sessionKey(record.session)) &&
        Date.parse(record.launchedAt) >= askedAt,
    ),
  ];
  return confirmed.length === 0
    ? combined
    : combined.toSorted(
        (a, b) => Date.parse(a.launchedAt) - Date.parse(b.launchedAt),
      );
}
