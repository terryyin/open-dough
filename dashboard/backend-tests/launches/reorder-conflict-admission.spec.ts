// A request handing over a backlog reorder conflict admits its own task: the
// conflict alone names it, states its goal, places its session and identifies
// its launch. A conflict asked again: ./reorder-conflict-repeat.spec.ts.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { admittedLaunchRequest } from "../../server/agentLaunchAdmission.ts";
import {
  admittedStoryGoal,
  admittedStoryTitle,
  recordedRequest,
} from "../../server/hostLaunch.ts";
import {
  recordedLaunchRequestSchema,
  sameLaunch,
} from "../../src/launchRequest.ts";
import type { ReorderConflict } from "../../src/reorderConflictRequest.ts";

const began = new Date(2026, 8, 30, 14, 32);
const isolatedAutoLand = {
  workspace: "isolated",
  landing: "auto-land",
} as const;
const conflict = {
  baseRevision: "1a".repeat(20),
  identities: ["SEED-003#third", "SEED-001#first", "SEED-002#second"],
  incoming: "2b".repeat(20),
};
const asked = (facts: Partial<ReorderConflict> = {}) =>
  makeMe.aLaunchRequest
    .adHoc()
    .resolvingReorderConflict({ ...conflict, ...facts });
const admitted = (facts?: Partial<ReorderConflict>) =>
  admittedLaunchRequest(asked(facts).please());

test("names the task for the conflict and states both revisions and the drafted order on one line", () => {
  const request = admitted();

  expect(admittedStoryTitle(request, began)).toBe(
    "Resolve backlog reorder conflict",
  );
  expect(admittedStoryGoal(request, began)).toBe(
    `Combine a drafted backlog order with the order on origin. Base revision: ${"1a".repeat(20)}. Incoming revision: ${"2b".repeat(20)}. Drafted order, first to last: SEED-003#third, SEED-001#first, SEED-002#second`,
  );
});

test("keeps the conflict, its label and its session policy on the launch record", () => {
  const recorded = recordedRequest(admitted(), began);

  expect(recordedLaunchRequestSchema.parse(recorded)).toMatchObject({
    title: "Resolve backlog reorder conflict",
    reorderConflict: conflict,
    policy: isolatedAutoLand,
  });
});

test("lands automatically from an isolated workspace whether or not the request says so", () => {
  expect(admitted()).toMatchObject({ policy: isolatedAutoLand });
  expect(
    admittedLaunchRequest(asked().withPolicy(isolatedAutoLand).please()),
  ).toEqual(admitted());
});

test("another conflict, or none, is another launch", () => {
  const request = admitted();

  expect(sameLaunch(recordedRequest(request, began), admitted())).toBe(true);
  for (const other of [
    { baseRevision: "3c".repeat(20) },
    { incoming: "3c".repeat(20) },
    { identities: [...conflict.identities].reverse() },
    { identities: conflict.identities.slice(0, 2) },
  ])
    expect(sameLaunch(request, admitted(other))).toBe(false);
  expect(
    sameLaunch(
      request,
      makeMe.aLaunchRequest.adHoc().withPolicy(isolatedAutoLand).please(),
    ),
  ).toBe(false);
});

const wellFormed = asked().please();
for (const [addition, malformed] of [
  ["an instruction", asked().withInstruction("Put mine first.").please()],
  [
    "an image claim",
    {
      ...wellFormed,
      attachmentClaims: ["7d0f3a52-6c1e-4b8e-9a55-0c5f2f6f2b11"],
    },
  ],
  ["an image path", { ...wellFormed, attachments: ["/tmp/board.png"] }],
  [
    "an image digest",
    asked()
      .withAttachmentDigests(["d".repeat(64)])
      .please(),
  ],
  [
    "a follow-up",
    {
      ...wellFormed,
      followUp: { session: { host: "claude", sessionId: "earlier" } },
    },
  ],
  ["a maintenance mark", { ...wellFormed, maintenance: { due: "2026-11-25" } }],
  [
    "a review landing",
    asked().withPolicy({ workspace: "isolated", landing: "review" }).please(),
  ],
  [
    "the default checkout",
    asked()
      .withPolicy({ workspace: "default-checkout", landing: "auto-land" })
      .please(),
  ],
  [
    "an order that does not fit one line",
    asked({ identities: ["SEED-001#first\nSEED-002#second"] }).please(),
  ],
] as const) {
  test(`refuses a conflict with ${addition}`, () => {
    expect(() => admittedLaunchRequest(malformed)).toThrow(
      expect.objectContaining({
        status: 400,
        message: "The launch request is malformed.",
      }),
    );
  });
}
