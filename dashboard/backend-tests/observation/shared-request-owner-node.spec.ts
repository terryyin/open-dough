// Two live Dashboard processes and the installed CI diagnostic share one
// GitHub request owner on one private machine home and one fake GitHub
// route. The owner process is the one `dashboardsOnOneOwner` starts; the
// in-process transport does not create it.

import { expect, onTestFinished, test } from "vitest";
import { rateLimitedAnswer } from "../../test-support/originAnswers.ts";
import { untilReported } from "../../test-support/support/directedWait.ts";
import {
  expectHeldBack,
  timedRead,
} from "../../test-support/support/heldBackReads.ts";
import {
  answeringFirst,
  heldInTurn,
} from "../../test-support/support/heldGitHubAnswer.ts";
import { allocationRequestsSince } from "../../test-support/support/sharedAllocationReads.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
import { isWorkflowRead } from "../../test-support/support/sharedRequestOwner.ts";
import { allocationTurn, turns } from "../../test-support/support/turnReads.ts";
import {
  onOneAllocationOwner,
  ownerRequestsArrived,
} from "./sharedRequestOwnerAllocationCase.ts";

// Two live boundary processes plus a real owner can outlast Vitest's 5s default.
const realProcessMs = 30_000;

test(
  "two dashboards and the CI engine have eight requests at GitHub between them, a read both dashboards wait on is asked once, and one owner serves all three",
  async () => {
    await onOneAllocationOwner(
      async ({ machine, publication, published, admissionsFor }) => {
        const held = heldInTurn(published, publication.matches);
        machine.serve(held.answer);
        onTestFinished(held.releaseAll);
        const before = machine.github.calls.length;
        const most = machine.github.observeUnanswered();
        const { first, second } = machine;
        const reads = [
          ...[0, 1, 2, 3, 4].map((index) =>
            readAt(first, allocationTurn(publication, index).query),
          ),
          ...[4, 5, 6, 7, 8, 9].map((index) =>
            readAt(second, allocationTurn(publication, index).query),
          ),
        ];
        await machine.reached();
        await ownerRequestsArrived(machine, before, turns);
        const sharedSha = allocationTurn(publication, 4).sha;
        await expect.poll(() => admissionsFor(sharedSha)).toBe(2);
        const ci = machine.ciWorkflowRead();
        const atGitHub = allocationRequestsSince(first, before);
        expect(atGitHub).toHaveLength(turns);
        expect(new Set(atGitHub).size).toBe(turns);
        held.releaseAll();
        expect((await Promise.all(reads)).map(({ status }) => status)).toEqual(
          reads.map(() => 200),
        );
        expect(await ci).toMatchObject({ exitCode: 0 });
        expect(most()).toBe(turns);
        const since = machine.github.calls.slice(before);
        expect(since.filter(isWorkflowRead)).toHaveLength(1);
        expect(allocationRequestsSince(first, before).toSorted()).toEqual(
          publication.allocations
            .slice(0, 10)
            .map(({ sha }) => `commit ${sha}`)
            .toSorted(),
        );
        expect(machine.owners()).toHaveLength(1);
      },
    );
  },
  realProcessMs,
);

test(
  "a rate limit one dashboard meets holds back the other dashboard and the CI engine with nothing asked",
  async () => {
    await onOneAllocationOwner(async ({ machine, publication, published }) => {
      machine.serve(
        answeringFirst(
          published,
          publication.matches,
          rateLimitedAnswer(429, { "Retry-After": "600" }),
        ),
      );
      const refused = await timedRead(
        machine.first,
        allocationTurn(publication, 0).query,
      );
      expect(refused.body).toMatchObject({ retryAfterSeconds: 600 });
      const before = machine.github.calls.length;
      expectHeldBack(
        await timedRead(machine.second, allocationTurn(publication, 1).query),
        refused,
        "the other dashboard",
      );
      const ci = await machine.ciWorkflowRead();
      expect(ci.exitCode).toBe(75);
      expect(ci.stderr).toMatch(/GitHub directed a wait of \d+ s/);
      expect(machine.github.calls).toHaveLength(before);
      expect(machine.owners()).toHaveLength(1);
    });
  },
  realProcessMs,
);

test(
  "when a wait ends one request goes first for both dashboards, and the others follow once it is answered",
  async () => {
    await onOneAllocationOwner(
      async ({ machine, publication, published, admissionsFor }) => {
        machine.serve(
          answeringFirst(
            published,
            publication.matches,
            rateLimitedAnswer(429, { "Retry-After": "1" }),
          ),
        );
        const refused = await timedRead(
          machine.second,
          allocationTurn(publication, 0).query,
        );
        expect(refused).toMatchObject({
          status: 502,
          body: { retryAfterSeconds: 1 },
        });
        await untilReported(refused.arrivedAt, 1);
        const held = heldInTurn(published, publication.matches);
        machine.serve(held.answer);
        onTestFinished(held.releaseAll);
        const before = machine.github.calls.length;
        const most = machine.github.observeUnanswered();
        const reads = publication.allocations
          .slice(1, 5)
          .map(({ query }, index) =>
            readAt(index % 2 ? machine.first : machine.second, query),
          );
        await machine.reached();
        await ownerRequestsArrived(machine, before, 1);
        await expect
          .poll(() =>
            publication.allocations
              .slice(1, 5)
              .map(({ sha }) => admissionsFor(sha)),
          )
          .toEqual([1, 1, 1, 1]);
        held.releaseOldest();
        await ownerRequestsArrived(machine, before, 4);
        expect(most()).toBe(3);
        held.releaseAll();
        expect((await Promise.all(reads)).map(({ status }) => status)).toEqual([
          200, 200, 200, 200,
        ]);
      },
    );
  },
  realProcessMs,
);
