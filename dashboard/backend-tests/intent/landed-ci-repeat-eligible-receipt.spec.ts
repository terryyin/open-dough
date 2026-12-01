import { beforeAll, expect, test } from "vitest";
import { githubRequest } from "../../../Distribution/tests/skills/dough-execute-plan/github-actions-api-test-fixtures.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { spendRepeat } from "../../server/ciFollowUpAdmission.ts";
import { followUpAnswer } from "../../server/ciFollowUpBoundary.ts";
import { caseRefresh } from "../support/fixtureProject.ts";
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
  preparePublishedRepeatLanding,
  publishedRepeatLanding,
  readRepeatLedger,
  savedRequestEntry,
  source,
  workflow,
} from "./landedCiRepeatTestData.ts";

beforeAll(preparePublishedRepeatLanding);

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
    landing,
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
    (await followUpAnswer(source, ledger, caseRefresh(), inputs.signal)).cards,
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
    (await followUpAnswer(source, ledger, caseRefresh(), inputs.signal)).cards,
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

test("another dashboard spends the repeat allowance while collection prepares run 71, so collection sends no rerun", async () => {
  const { key, home, landing, original, runs, inputs } =
    await eligibleReceipt();
  const competing = makeMe
    .theCiRepeatRequest(original)
    .with({
      reference: {
        ...original.reference,
        averageMs: 98_800,
        evidence: original.reference.evidence.map((sample) =>
          sample.key === "run/1/1" ? { ...sample, ms: 94_000 } : sample,
        ),
      },
      submission: { kind: "accepted", explanation: "Other dashboard accepted" },
    })
    .please();
  let began!: () => void;
  const preparing = new Promise<void>((resolve) => {
    began = resolve;
  });
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const read = heldGithubReads(runs);
  const rerunRequests: number[] = [];
  const provider = githubRepeatProvider(source, workflow, {
    gh: async (args, signal) => {
      if (githubRequest(args).kind === "workflow") {
        began();
        await held;
      }
      return read(args, signal) as Promise<unknown>;
    },
    repeat: ({ runId }) => {
      rerunRequests.push(runId);
      return Promise.resolve({ kind: "accepted", status: 201 });
    },
    readProof: heldRepeatProof,
  });

  const collection = collectCiFollowUps({
    ...inputs,
    configuredProvider: () => provider,
    retainedProvider: () => provider,
  });
  try {
    const reachedPreparation = await Promise.race([
      preparing.then(() => true),
      collection.then(() => false),
    ]);
    expect(reachedPreparation, "collection reached preparation").toBe(true);
    const spent = await spendRepeat(source.id, landing, competing, home);
    expect(spent, "other dashboard spent the allowance").toBe(true);
  } finally {
    release();
    await collection;
  }

  expect(rerunRequests, "rerun requests").toEqual([]);
  const retained = (await readRepeatLedger(home)).landings[key]?.request;
  expect(
    [retained?.reference, retained?.submission],
    "other dashboard's reference and submission",
  ).toEqual([competing.reference, competing.submission]);
});
