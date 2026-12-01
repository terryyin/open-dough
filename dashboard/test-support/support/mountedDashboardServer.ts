import type { LocalBoundary } from "../../server/localBoundary.ts";

// The worker mounts every local boundary but the incident record lifecycle,
// which belongs to a server process.
export function mountedBoundaries(
  boundaries: readonly LocalBoundary[],
): readonly LocalBoundary[] {
  return boundaries.filter(({ name }) => name !== "dough-incident-record");
}
