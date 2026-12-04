// The project cards read resolves every retained Done identity through one
// verified trunk and its shared published history, leaves the ledger bytes
// untouched, answers a candidate-free project before any Git verification and
// fails when the published evidence it needs is unreadable.
import { execFileSync } from "node:child_process";
import { readFileSync, renameSync } from "node:fs";
import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { answerCiFollowUp } from "../../server/ciFollowUpBoundary.ts";
import { changeFollowUps, followUpKey } from "../../server/ciFollowUpStore.ts";
import { ciFollowUpDocument } from "../../server/durableDashboardDocuments.ts";
import { machineDocumentAt } from "../../server/machineHome.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import {
  UnreadFollowUpEvidence,
  type FollowUpRefresh,
} from "../../server/completedCiFollowUps.ts";
import { caseRefresh } from "../support/fixtureProject.ts";
import { secondIdentity } from "../support/landedCiFollowUpSecondIdentity.ts";
import {
  buildAt,
  endpointIdentity,
  followUpGet,
  openFollowUpCheckout,
  recoveredRequest,
  source,
  target,
} from "../support/landedCiFollowUpReadingCase.ts";

const entryAt = (revision: string, identity = endpointIdentity) =>
  makeMe.aCiFollowUpEntry
    .with({
      project: source.id,
      identity,
      revision,
      target,
      eligible: true,
      receipts: ["71000000-0000-4000-8000-000000000071"],
      request: recoveredRequest(
        revision,
        buildAt(revision, 71, "2026-11-10T07:00:00.000Z", 120_000),
        buildAt(revision, 71, "2026-11-10T07:05:00.000Z", 100_000, 2),
        [],
      ),
    })
    .please();

const cardsOf = (refresh: FollowUpRefresh, signal: AbortSignal) =>
  answerCiFollowUp(followUpGet(`id=${source.id}`), refresh, signal);

// Retains the endpoint story's landing and later revision and the second
// story's Done and trunk revisions in the follow-up ledger.
const retainDoneLandings = async (
  checkout: Awaited<ReturnType<typeof openFollowUpCheckout>>,
) => {
  const { landing, later, trunk, secondDone } = checkout.revisions;
  await changeFollowUps(() => ({
    landings: Object.fromEntries(
      [
        entryAt(landing),
        entryAt(later),
        entryAt(secondDone, secondIdentity),
        entryAt(trunk, secondIdentity),
      ].map((entry) => [
        followUpKey(source.id, { target, revision: entry.revision }),
        entry,
      ]),
    ),
  }));
};

const ledgerBytes = () => readFileSync(machineDocumentAt(ciFollowUpDocument));

const hideReviewObjects = () => {
  const review = reviewRepositoryPath(source);
  const objects = execFileSync("git", ["rev-parse", "--git-path", "objects"], {
    cwd: review,
    encoding: "utf8",
  }).trim();
  const stored = objects.startsWith("/") ? objects : `${review}/${objects}`;
  renameSync(stored, `${stored}-unreadable`);
  onTestFinished(() => {
    renameSync(`${stored}-unreadable`, stored);
  });
};

const stoppedAtFinish = () => {
  const stopped = new AbortController();
  onTestFinished(() => {
    stopped.abort();
  });
  return stopped.signal;
};

test("every Done identity's exact landing is a card; older revisions and ledger bytes stay as they were", async () => {
  const checkout = await openFollowUpCheckout();
  const { landing, secondDone } = checkout.revisions;
  await retainDoneLandings(checkout);
  const ledger = ledgerBytes();

  await expect(
    cardsOf(caseRefresh(), stoppedAtFinish()),
  ).resolves.toMatchObject({
    publishedRevision: checkout.trunkSha,
    cards: [
      { revision: landing, identity: endpointIdentity, kind: "recovered" },
      { revision: secondDone, identity: secondIdentity, kind: "recovered" },
    ],
  });
  expect(ledgerBytes()).toEqual(ledger);
});

test("unreadable published history fails the cards read and leaves the ledger bytes as they were", async () => {
  await retainDoneLandings(await openFollowUpCheckout());
  const refresh = caseRefresh();
  const signal = stoppedAtFinish();
  await cardsOf(refresh, signal);
  const ledger = ledgerBytes();
  hideReviewObjects();

  const failure = await cardsOf(refresh, signal).catch(
    (error: unknown) => error,
  );
  expect(failure).toBeInstanceOf(UnreadFollowUpEvidence);
  expect(failure).toMatchObject({
    message: expect.stringMatching(
      /^Published completion history could not be read/,
    ) as string,
  });
  expect(ledgerBytes()).toEqual(ledger);
});

test("a project without retained Done follow-ups answers no cards before any Git verification", async () => {
  const { landing } = (await openFollowUpCheckout()).revisions;
  await changeFollowUps(() => ({
    landings: {
      other: { ...entryAt(landing), project: "elsewhere" },
    },
  }));
  const unverifiable = new Proxy({} as FollowUpRefresh, {
    get() {
      throw new Error("Git verification is not needed without candidates");
    },
  });

  await expect(
    cardsOf(unverifiable, new AbortController().signal),
  ).resolves.toEqual({ cards: [] });
});
