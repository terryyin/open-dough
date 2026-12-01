import { beforeAll, expect, test } from "vitest";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { followUpAnswer } from "../../server/ciFollowUpBoundary.ts";
import { caseRefresh } from "../support/fixtureProject.ts";
import { collectCiFollowUps } from "../../server/ciFollowUpCollection.ts";
import { changeFollowUps, followUpKey } from "../../server/ciFollowUpStore.ts";
import { deliverLanding } from "../../server/launchLandingReporting.ts";
import type { GithubEvidence } from "./landedCiRepeatGithubEvidence.ts";
import {
  prepareRepeatReceiptLaunch,
  repeatPassInputs,
  repeatReceiptLaunch,
  repeatReceiptPass,
} from "./landedCiRepeatReceipt.ts";
import {
  readRepeatLedger,
  savedRequestEntry,
  source,
} from "./landedCiRepeatTestData.ts";

beforeAll(prepareRepeatReceiptLaunch);

test("a Done receipt at exactly 105 seconds against five kept 100 second prior builds gets one rerun request, saved as intent before it is sent and as accepted after the reply, and reads as a card", async () => {
  const launch = await repeatReceiptLaunch();
  const { submission, reporting, workspace } = launch;
  const prepared = await deliverLanding(
    submission,
    reporting.origin,
    "prepare",
  );
  expect(prepared.state).toBe("prepared");
  await git(workspace, "push", "--quiet", "origin", "HEAD:refs/heads/main");
  const recorded = await deliverLanding(submission, reporting.origin, "record");
  expect(recorded).toEqual({ ...prepared, state: "recorded" });

  const kept = await repeatReceiptPass(launch, 105);
  const { home, key, original } = kept;
  const waiting = savedRequestEntry(72, 120, 100);
  const waitingRequest = waiting.request;
  if (waitingRequest?.provider !== "github")
    throw new Error("Expected a waiting GitHub request");
  await changeFollowUps(
    (ledger) => ({
      landings: {
        ...ledger.landings,
        [followUpKey(source.id, waiting)]: waiting,
      },
    }),
    home,
  );
  const runs = new Map<number, GithubEvidence>([
    [71, { original }],
    [72, { original: waitingRequest }],
  ]);
  let began!: () => void;
  let release!: () => void;
  const submitted = new Promise<void>((resolve) => {
    began = resolve;
  });
  const reply = new Promise<void>((resolve) => {
    release = resolve;
  });
  const reruns: number[] = [];
  let heldAs: string | undefined;
  const pass = repeatPassInputs(kept, runs, {
    repeat: async ({ runId }) => {
      reruns.push(runId);
      heldAs = (await readRepeatLedger(home)).landings[key]?.request?.submission
        .kind;
      began();
      await reply;
      return { kind: "accepted", status: 201 };
    },
  });
  const collection = collectCiFollowUps(pass);
  try {
    await Promise.race([submitted, collection]);
    expect(reruns, "one rerun request").toEqual([71]);
    expect(heldAs, "intent saved before the request is sent").toBe("intent");
    expect(
      await deliverLanding(submission, reporting.origin, "record"),
    ).toEqual(recorded);
  } finally {
    release();
    await collection;
  }
  expect(
    (await readRepeatLedger(home)).landings[key]?.request?.submission.kind,
    "accepted saved after the reply",
  ).toBe("accepted");
  expect((await readRepeatLedger(home)).landings[key]?.receipts).toEqual([
    recorded.receipt,
  ]);

  await collectCiFollowUps(pass);
  expect(reruns, "rerun requests").toEqual([71]);
  const ledger = await readRepeatLedger(home);
  expect(
    (await followUpAnswer(source, ledger, caseRefresh(), pass.signal)).cards,
    "accepted request's card",
  ).toMatchObject([
    {
      kind: "unverified",
      explanation: "No later attempt of the original run has been observed",
      reviewable: true,
      originalMs: 105000,
      averageMs: 100000,
    },
  ]);
});
