// Closing the local authenticated read boundary over real HTTP with the
// synthetic `gh` ends the reads waiting their turn at GitHub with the
// outstanding ones (github-request-admission.mjs). Turns, arrival order,
// departures and queued bounds: ./authenticated-read-request-turns.spec.ts;
// each answer's `Server-Timing`: ./authenticated-read-server-timing.spec.ts.

import { expect, test } from "../../test-support/support/pageTest.ts";
import {
  developmentBoundary,
  startDashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import { processRunning } from "../../test-support/support/processGroup.ts";
import { abandonedRequest } from "../../test-support/support/rawHttp.ts";
import { allocationRequestsSince } from "../../test-support/support/sharedAllocationReads.ts";
import { askedSince, readUrl } from "../../test-support/support/sharedReads.ts";
import {
  arrived,
  publishedAllocationTurns,
  servedAllocationTurns,
  turns,
} from "../../test-support/support/turnReads.ts";
import { trackOwnerAdmissions } from "./shared-request-owner-admission-probe.mjs";

test("closing the server ends the waiting reads with the outstanding ones", async () => {
  const publication = await publishedAllocationTurns();
  const { allocations } = publication;
  const admission = trackOwnerAdmissions(allocations);
  try {
    const server = await startDashboardServer({
      ...developmentBoundary,
      ghTransport: "cli",
    });
    try {
      const held = await servedAllocationTurns(server, publication);
      try {
        const leaveOpen = (query: string) =>
          abandonedRequest({
            url: readUrl(server.baseURL, query),
            headers: { Origin: server.origin },
          });
        for (const { query } of allocations.slice(0, turns)) leaveOpen(query);
        await arrived(server, held.before, turns);
        for (const { query } of allocations.slice(turns)) leaveOpen(query);
        await expect
          .poll(() =>
            allocations.slice(turns).map(({ sha }) => admission.count(sha)),
          )
          .toEqual([1, 1, 1, 1]);
        const ghPid = server.ghPid();
        await server.close();
        expect(processRunning(ghPid)).toBe(false);
        expect(allocationRequestsSince(server, held.before).toSorted()).toEqual(
          allocations
            .slice(0, turns)
            .map(({ sha }) => `commit ${sha}`)
            .toSorted(),
        );
        expect(askedSince(server, held.before)).toHaveLength(turns);
      } finally {
        held.releaseAll();
      }
    } finally {
      await server.close();
    }
  } finally {
    admission.close();
    await publication.cleanup();
  }
});
