// Two owners standing in for two servers start overlapping requests on one
// composed machine that keeps no attempt and no start: one start per story
// is admitted, and distinct stories each admit.
import assert from "node:assert/strict";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import { storyOf, type AgentLaunchRequest } from "../../src/agentLaunch.ts";
import { runUntilOwnerCloses } from "./runUntilOwnerCloses.ts";

const story = { identity: "SEED-001#first", title: "First story" };
const anotherStory = { identity: "SEED-002#second", title: "Second story" };

async function overlappingAdmissions(
  localRequest: AgentLaunchRequest,
  independentRequest: AgentLaunchRequest,
) {
  const folder = fs.mkdtempSync(path.join(tmpdir(), "dough-cross-admission-"));
  const machine = (await makeMe.aLaunchMachine)
    .checkingOut(folder)
    .attachingIn(folder)
    .please();
  const admissions = [localRequest, independentRequest].map((request) => {
    const owner = new LaunchAttemptOwner();
    const run = vi.fn<AttemptRun>(runUntilOwnerCloses);
    const reply = owner.accept(request, run, undefined, machine);
    return { owner, run, reply };
  });
  try {
    const [local, independent] = await Promise.all(
      admissions.map(async ({ run, reply }) => ({
        answer: await reply,
        effects: run.mock.calls.length,
      })),
    );
    assert(local && independent);
    return { local, independent, kept: await machine.attempts.keptAttempts() };
  } finally {
    for (const { owner } of admissions) owner.close();
    await Promise.allSettled(admissions.map(({ reply }) => reply));
    await Promise.all(admissions.map(({ owner }) => owner.drain()));
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

test("admits one start per story across owners", async () => {
  const execution = makeMe.aLaunchRequest.executing(story).please();
  const refinement = makeMe.aLaunchRequest.refining(story).please();

  const { local, independent, kept } = await overlappingAdmissions(
    execution,
    refinement,
  );
  const executionWon = local.answer.kind === "accepted";
  const [winner, refused] = executionWon
    ? [local, independent]
    : [independent, local];

  expect(winner.answer.kind).toBe("accepted");
  expect(refused.answer).toMatchObject({
    kind: "failed",
    reason: "already-starting",
  });
  expect([winner.effects, refused.effects]).toEqual([1, 0]);
  expect(kept?.map((attempt) => attempt.request)).toEqual([
    executionWon ? execution : refinement,
  ]);
});

test("admits both starts for distinct stories", async () => {
  const execution = makeMe.aLaunchRequest.executing(story).please();
  const refinement = makeMe.aLaunchRequest.refining(anotherStory).please();

  const { local, independent, kept } = await overlappingAdmissions(
    execution,
    refinement,
  );

  for (const { answer, effects } of [local, independent]) {
    expect([answer.kind, effects]).toEqual(["accepted", 1]);
  }
  const identities = kept?.map(({ request }) => storyOf(request)).sort();
  expect(identities).toEqual([story.identity, anotherStory.identity]);
});
