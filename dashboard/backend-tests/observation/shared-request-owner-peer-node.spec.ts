// Each Dashboard records a shared GitHub refusal itself, and one client
// leaving or one Dashboard stopping leaves the other Dashboard's read running
// on the same request owner.

import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { httpErrorAnswer } from "../../test-support/originAnswers.ts";
import {
  answeringFirst,
  heldInTurn,
} from "../../test-support/support/heldGitHubAnswer.ts";
import { inspect } from "../../test-support/support/readDiagnostics.ts";
import { abandonedRequest } from "../../test-support/support/rawHttp.ts";
import { allocationRequestsSince } from "../../test-support/support/sharedAllocationReads.ts";
import { readAt, readUrl } from "../../test-support/support/sharedReads.ts";
import { allocationTurn } from "../../test-support/support/turnReads.ts";
import {
  onOneAllocationOwner,
  ownerRequestsArrived,
  type AllocationDashboards,
} from "./sharedRequestOwnerAllocationCase.ts";

const source = makeMe.aPublishedSource.openDough.please();
const realProcessMs = 30_000;

function allocationsHeld(
  { machine, published, publication }: AllocationDashboards,
  firstAnswer?: number,
) {
  const { matches } = publication;
  const held = heldInTurn(
    firstAnswer === undefined
      ? published
      : answeringFirst(published, matches, httpErrorAnswer(firstAnswer)),
    matches,
  );
  machine.serve(held.answer);
  onTestFinished(held.releaseAll);
  return { ...held, before: machine.github.calls.length };
}

test(
  "each dashboard records the shared refusal of a read both waited on",
  async () => {
    await onOneAllocationOwner(async (dashboards) => {
      const { machine, publication, admissionsFor } = dashboards;
      const { first, second } = machine;
      const failing = allocationsHeld(dashboards, 403);
      const { sha, query } = allocationTurn(publication, 0);
      const failed = [first, second].map((server) => readAt(server, query));
      await ownerRequestsArrived(machine, failing.before, 1);
      await expect.poll(() => admissionsFor(sha), { timeout: 10_000 }).toBe(2);
      failing.releaseAll();
      expect((await Promise.all(failed)).map(({ status }) => status)).toEqual([
        502, 502,
      ]);
      expect(machine.github.calls).toHaveLength(failing.before + 1);
      for (const server of [first, second])
        expect((await inspect(server, source.id)).failures).toMatchObject([
          {
            cause: "http",
            status: 403,
            category: "addition",
            pin: publication.revision,
          },
        ]);
    });
  },
  realProcessMs,
);

test(
  "abandoning a client or stopping one dashboard leaves the other dashboard's read running",
  async () => {
    await onOneAllocationOwner(async (dashboards) => {
      const { machine, publication, admissionsFor } = dashboards;
      const { first, second } = machine;
      const held = allocationsHeld(dashboards);
      const departing = allocationTurn(publication, 1);
      const stopping = allocationTurn(publication, 2);
      const left = abandonedRequest({
        url: readUrl(first.baseURL, departing.query),
        headers: { Origin: first.origin },
      });
      const stays = readAt(second, departing.query);
      const closing = abandonedRequest({
        url: readUrl(first.baseURL, stopping.query),
        headers: { Origin: first.origin },
      });
      const outlives = readAt(second, stopping.query);
      await ownerRequestsArrived(machine, held.before, 2);
      await expect
        .poll(
          () => [admissionsFor(departing.sha), admissionsFor(stopping.sha)],
          {
            timeout: 10_000,
          },
        )
        .toEqual([2, 2]);
      left.cutAfter(0);
      await machine.reached();
      await machine.close(first);
      closing.cutAfter(0);
      await machine.reached();
      held.releaseAll();
      expect((await stays).status).toBe(200);
      expect((await outlives).status).toBe(200);
      expect(allocationRequestsSince(second, held.before).toSorted()).toEqual(
        publication.allocations
          .slice(1, 3)
          .map(({ sha }) => `commit ${sha}`)
          .toSorted(),
      );
      expect(machine.owners()).toHaveLength(1);
    });
  },
  realProcessMs,
);
