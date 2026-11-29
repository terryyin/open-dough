import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { followUpAnswer } from "../../server/ciFollowUpBoundary.ts";
import { collectCiFollowUps } from "../../server/ciFollowUpCollection.ts";
import { githubRepeatProvider } from "../../server/ciFollowUpGithubProvider.ts";
import { changeFollowUps, followUpKey } from "../../server/ciFollowUpStore.ts";
import { landingCompletesStory } from "../../server/completedStoryCapture.ts";
import {
  heldGithubReads,
  heldRepeatProof,
  type GithubEvidence,
} from "./landedCiRepeatGithubEvidence.ts";
import {
  publishedRepeatLanding,
  readRepeatLedger,
  savedRequestEntry,
  source,
  workflow,
} from "./landedCiRepeatTestData.ts";

const beside120And100 = { originalMs: 120000, averageMs: 100000 };

async function eligibleReceipt(
  beside: ReturnType<typeof savedRequestEntry>[] = [],
) {
  const { home, landing, history, original } = await publishedRepeatLanding(
    120,
    100,
  );
  const key = followUpKey(source.id, landing);
  const eligible = makeMe.aCiFollowUpEntry
    .with({
      project: source.id,
      identity: landing.identity,
      revision: landing.revision,
      target: landing.target,
      eligible: true,
      receipts: [landing.receipt],
      capture: landing,
    })
    .please();
  await changeFollowUps(
    () => ({
      landings: Object.fromEntries(
        [eligible, ...beside].map((entry) => [
          followUpKey(source.id, entry),
          entry,
        ]),
      ),
    }),
    home,
  );
  const runs = new Map<number, GithubEvidence>([[71, { original }]]);
  for (const { request } of beside)
    if (request?.provider === "github" && request.original.runId !== undefined)
      runs.set(request.original.runId, { original: request });
  return {
    key,
    home,
    original,
    runs,
    inputs: {
      source,
      history,
      home,
      signal: new AbortController().signal,
      matchesStoryCompletion: async (identity, capture, signal) =>
        (await landingCompletesStory(
          source,
          identity,
          capture,
          { remote: capture.remote, target: source.ref },
          signal,
        )) === "matched",
    } satisfies Omit<
      Parameters<typeof collectCiFollowUps>[0],
      "configuredProvider" | "retainedProvider"
    >,
  };
}

test("a kept eligible receipt whose rerun request the provider refuses reads refused beside its original and average, and no later pass asks again", async () => {
  const { key, home, runs, inputs } = await eligibleReceipt([
    savedRequestEntry(72, 120, 100),
  ]);
  const rerunRequests: number[] = [];
  const provider = githubRepeatProvider(source, workflow, {
    gh: heldGithubReads(runs),
    repeat: ({ runId }) => {
      rerunRequests.push(runId);
      return Promise.resolve({
        kind: "refused",
        reason: "provider-refused",
        status: 403,
      });
    },
    readProof: heldRepeatProof,
  });
  const pass = {
    ...inputs,
    configuredProvider: () => provider,
    retainedProvider: () => provider,
  };

  await collectCiFollowUps(pass);
  const ledger = await readRepeatLedger(home);
  expect(ledger.landings[key]?.request?.submission.kind, "saved reply").toBe(
    "refused",
  );
  expect(
    (await followUpAnswer(source, ledger, inputs.signal)).cards,
    "refused card",
  ).toMatchObject([
    {
      kind: "unverified",
      explanation: expect.stringContaining("refused") as unknown,
      ...beside120And100,
    },
  ]);

  await collectCiFollowUps(pass);
  expect(rerunRequests, "rerun requests").toEqual([71]);
});

test("a kept eligible receipt whose rerun request gets no definitive reply stays unverified and shows the later 104 second passing repeat", async () => {
  const { key, home, original, runs, inputs } = await eligibleReceipt();
  const rerunRequests: number[] = [];
  const provider = githubRepeatProvider(source, workflow, {
    gh: heldGithubReads(runs),
    repeat: ({ runId }) => {
      rerunRequests.push(runId);
      return Promise.resolve({
        kind: "uncertain",
        reason: "submission-unconfirmed",
        status: 503,
      });
    },
    readProof: heldRepeatProof,
  });
  const pass = {
    ...inputs,
    configuredProvider: () => provider,
    retainedProvider: () => provider,
  };

  await collectCiFollowUps(pass);
  expect(
    (await readRepeatLedger(home)).landings[key]?.request?.submission.kind,
    "saved reply",
  ).toBe("uncertain");
  runs.set(71, { original, repeat: { seconds: 104 } });

  await collectCiFollowUps(pass);
  const ledger = await readRepeatLedger(home);
  expect(ledger.landings[key]?.request?.outcome.settled, "repeat read").toBe(
    true,
  );
  expect(
    (await followUpAnswer(source, ledger, inputs.signal)).cards,
    "stays unverified",
  ).toMatchObject([
    {
      kind: "unverified",
      explanation: expect.stringContaining("uncertain") as unknown,
      repeatMs: 104000,
      ...beside120And100,
    },
  ]);
  expect(rerunRequests, "rerun requests").toEqual([71]);
});
