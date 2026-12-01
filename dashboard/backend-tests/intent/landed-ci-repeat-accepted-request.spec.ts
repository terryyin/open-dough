import { beforeAll, expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { followUpAnswer } from "../../server/ciFollowUpBoundary.ts";
import { caseRefresh } from "../support/fixtureProject.ts";
import { collectCiFollowUps } from "../../server/ciFollowUpCollection.ts";
import { githubRepeatProvider } from "../../server/ciFollowUpGithubProvider.ts";
import { changeFollowUps, followUpKey } from "../../server/ciFollowUpStore.ts";
import { performIntentCiHistoryRead } from "../../server/intentCiHistoryRead.ts";
import { updateProjectHistory } from "../../server/landedCiKeepEvidence.ts";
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

test("a kept accepted request asks for no rerun, reads its repeat in progress, then a possible slowdown at 106 seconds beside the 105 second original and 100 second average, and keeps the original in history", async () => {
  const { home, landing, history, original } = await publishedRepeatLanding(
    105,
    100,
  );
  const key = followUpKey(source.id, landing);
  const prior = savedRequestEntry(72, 120, 100);
  if (prior.request?.provider !== "github")
    throw new Error("Expected a kept GitHub request beside the story");
  await changeFollowUps(
    () => ({
      landings: {
        [key]: makeMe.aCiFollowUpEntry
          .with({
            project: source.id,
            identity: landing.identity,
            revision: landing.revision,
            target: landing.target,
            eligible: true,
            receipts: [landing.receipt],
            capture: landing,
            request: original,
          })
          .please(),
        [followUpKey(source.id, prior)]: prior,
      },
    }),
    home,
  );
  await updateProjectHistory(source.id, () => history, home);
  const runs = new Map<number, GithubEvidence>([
    [71, { original }],
    [72, { original: prior.request }],
  ]);
  const rerunRequests: number[] = [];
  const provider = githubRepeatProvider(source, workflow, {
    gh: heldGithubReads(runs),
    repeat: ({ runId }) => {
      rerunRequests.push(runId);
      return Promise.resolve({ kind: "accepted", status: 201 });
    },
    readProof: heldRepeatProof,
  });
  const signal = new AbortController().signal;
  const pass = {
    source,
    history,
    home,
    signal,
    configuredProvider: () => provider,
    retainedProvider: () => provider,
    matchesStoryCompletion: () => Promise.resolve(true),
  };

  await collectCiFollowUps(pass);
  expect(rerunRequests, "no second request").toEqual([]);

  runs.set(71, { original, repeat: { seconds: 106, status: "in_progress" } });
  await collectCiFollowUps(pass);
  const progressing = await readRepeatLedger(home);
  expect(
    progressing.landings[key]?.request?.outcome.kind,
    "progress read",
  ).toBe("progress");
  expect(
    (await followUpAnswer(source, progressing, caseRefresh(), signal)).cards,
    "progress card",
  ).toMatchObject([{ kind: "progress", explanation: "CI rerun in progress" }]);

  runs.set(71, { original, repeat: { seconds: 106 } });
  await collectCiFollowUps(pass);
  const finished = await readRepeatLedger(home);
  expect(finished.landings[key]?.request?.outcome.settled, "repeat read").toBe(
    true,
  );
  expect(
    (await followUpAnswer(source, finished, caseRefresh(), signal)).cards,
    "slow card",
  ).toMatchObject([
    {
      kind: "slow",
      explanation: "Possible CI slowdown",
      originalMs: 105000,
      repeatMs: 106000,
      averageMs: 100000,
    },
  ]);
  expect(
    await performIntentCiHistoryRead(source, undefined, { home, signal }),
    "original kept",
  ).toMatchObject({
    answer: { reference: { selected: { key: "run/71/1", ms: 105000 } } },
  });
  expect(rerunRequests, "rerun requests").toEqual([]);
});
