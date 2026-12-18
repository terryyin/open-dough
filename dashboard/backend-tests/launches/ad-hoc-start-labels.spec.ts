// An admitted ad hoc Start names its Taken story, and states that story's
// expectation, with the developer's text and whitespace runs collapsed.
// recordedRequest keeps a session label cut at 40 characters, or the launch
// time when the text is blank or holds a control character, and keeps the
// instruction as typed. Admission then records the story name on the launch
// (../../server/launchRun.ts). Brackets cannot be a backlog link, so that
// story is named for the launch time while its expectation keeps the text.
// Admission refuses page-sent identity and maintenance.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { admittedLaunchRequest } from "../../server/agentLaunchAdmission.ts";
import {
  admittedStoryGoal,
  admittedStoryTitle,
  launchRecordTitle,
  recordedRequest,
} from "../../server/hostLaunch.ts";
import { RefusedRequest } from "../../server/localOrigin.ts";
import {
  agentLaunchRequestSchema,
  launchTextLimit,
} from "../../src/launchRequest.ts";

const began = new Date(2026, 8, 30, 14, 32);
const titled = (instruction?: string) => {
  const request = admittedLaunchRequest(
    makeMe.aLaunchRequest
      .adHoc(instruction === undefined ? {} : { instruction })
      .please(),
  );
  return {
    ...recordedRequest(request, began),
    title: admittedStoryTitle(request, began),
  };
};

test("keeps the text as typed and titles the Start with it", () => {
  const text = "why is the CI slow on main?";

  expect(titled(text)).toMatchObject({ title: text, instruction: text });
});

for (const [blank, instruction] of [
  ["no text", undefined],
  ["only spaces", "   "],
  ["a control character", "beep\u0007 please"],
] as const) {
  test(`titles a Start with ${blank} for its launch time`, () => {
    const request = admittedLaunchRequest(
      makeMe.aLaunchRequest
        .adHoc(instruction === undefined ? {} : { instruction })
        .please(),
    );

    expect(admittedStoryTitle(request, began)).toBe(
      "Ad hoc work — 30 Sep, 14:32",
    );
    expect(admittedStoryGoal(request, began)).toBe(
      "Ad hoc work — 30 Sep, 14:32",
    );
  });
}

test("cuts a long session label to 40 characters and keeps the instruction as typed", () => {
  const text =
    "Investigate the\n\tslow\t\tbuild step and why\r\nit regressed lately";
  const request = admittedLaunchRequest(
    makeMe.aLaunchRequest.adHoc({ instruction: text }).please(),
  );

  expect(recordedRequest(request, began)).toMatchObject({
    title: "Investigate the slow build step and why …",
    instruction: text,
  });
});

test("names the admitted story and its expectation with the full instruction", () => {
  const text =
    "Investigate the\n\tslow\t\tbuild step and why\r\nit regressed lately";
  const request = admittedLaunchRequest(
    makeMe.aLaunchRequest.adHoc({ instruction: text }).please(),
  );
  const collapsed =
    "Investigate the slow build step and why it regressed lately";

  expect(admittedStoryTitle(request, began)).toBe(collapsed);
  expect(admittedStoryGoal(request, began)).toBe(collapsed);
});

test("names a bracketed instruction for the launch time and keeps that text as the expectation", () => {
  const text =
    "Investigate the slow build step and why it regressed [today] after release";
  const request = admittedLaunchRequest(
    makeMe.aLaunchRequest.adHoc({ instruction: text }).please(),
  );

  expect(admittedStoryTitle(request, began)).toBe(
    "Ad hoc work — 30 Sep, 14:32",
  );
  expect(admittedStoryGoal(request, began)).toBe(text);
});

test("keeps a story name the launch record can store", () => {
  const fitted = "Keep this work local Review before implementing";
  expect(launchRecordTitle(fitted)).toBe(fitted);

  const text = `${"line ".repeat(80)}end`;
  const kept = launchRecordTitle(text);

  expect(kept).toHaveLength(launchTextLimit);
  expect(kept.endsWith("…")).toBe(true);
  expect(text.startsWith(kept.slice(0, -1))).toBe(true);
});

test("refuses an ad hoc request naming an identity", () => {
  const request = {
    ...makeMe.aLaunchRequest.adHoc().please(),
    identity: "SEED-1#some-story",
  };

  expect(() => admittedLaunchRequest(request)).toThrow(RefusedRequest);
});

test("refuses a maintenance mark supplied by the page", () => {
  const request = makeMe.aLaunchRequest
    .adHoc({ instruction: "/maintain-feedback-cycle" })
    .please();
  const marked = { ...request, maintenance: { due: "2026-11-25" } };

  expect(() => admittedLaunchRequest(request)).not.toThrow();
  expect(agentLaunchRequestSchema.parse(marked)).toMatchObject({
    maintenance: marked.maintenance,
  });
  expect(() => admittedLaunchRequest(marked)).toThrow(
    expect.objectContaining({
      status: 400,
      message: "The launch request is malformed.",
    }),
  );
});
