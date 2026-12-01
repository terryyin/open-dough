// A revision check asked before a fresh read cannot replace what that read
// published: Retry story reference reads C while a check that will name B is
// held, and B's late answer leaves C and C's Checked time.
import { expect, onTestFinished, test, vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { noteLimit } from "../../src/readingLimit.ts";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import { storyCard } from "./board-reading-page.ts";
import {
  holdRevisionChecks,
  occupyRevisionStreamSlots,
} from "./revision-check-delivery.ts";
import {
  followReference,
  mountReferences,
  openDependencies,
  referenceNotice,
  retryReference,
} from "./story-reference-frame.ts";
import {
  canonicalTexts,
  filesAt,
  later,
  pinnedStoryEntry,
  referenceWork,
} from "./story-reference-publication.ts";

const checkedTime = () =>
  page
    .getByText(/^Checked /)
    .element()
    .querySelector("time")?.dateTime;

test("a check that named B before Retry story reference published C leaves C and its Checked time", async () => {
  await occupyRevisionStreamSlots();
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout"],
    shouldAdvanceTime: true,
  });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const work = referenceWork();
  const atB = makeMe.aPublishedWork
    .with({
      ...work,
      revision: "b2".repeat(20),
      confirmedAt: "2026-02-02T00:00:00.000Z",
    })
    .please();
  const nextAtC = { ...work, revision: "c3".repeat(20) };
  const atC = makeMe.aPublishedWork
    .with({
      ...nextAtC,
      backlog: [...work.backlog, pinnedStoryEntry(later, nextAtC)],
      confirmedAt: "2026-03-03T00:00:00.000Z",
    })
    .please();
  const checks = holdRevisionChecks({ changed: true, revision: atB.revision });
  const frame = await mountReferences(work, {
    detailFile: filesAt(canonicalTexts()),
    revisionCheck: checks.revisionCheck,
  });
  await openDependencies();
  await followReference(later.identity);
  await expect.element(retryReference).toBeVisible();

  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.poll(() => checks.asked()).toBe(1);

  frame.queueSnapshot(atC);
  frame.queueSnapshot(atB);
  await retryReference.click();
  await expect.element(storyCard(later.title)).toBeVisible();
  await expect.element(referenceNotice).toBeEmptyDOMElement();
  await expect.poll(checkedTime).toBe(atC.confirmedAt);
  const asked = frame.snapshotAsks.length;

  checks.answer(0);
  // A late answer that asked for B would ask its read within a few frames.
  for (let paint = 0; paint < 5; paint += 1)
    await new Promise((painted) => requestAnimationFrame(painted));
  await expect.element(storyCard(later.title)).toBeVisible();
  expect(frame.snapshotAsks).toHaveLength(asked);
  expect(checkedTime()).toBe(atC.confirmedAt);
});

test("Retry story reference reads new published work during a GitHub wait", async () => {
  vi.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z"), toFake: ["Date"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const work = referenceWork();
  const next = { ...work, revision: "b2".repeat(20) };
  const updated = makeMe.aPublishedWork
    .with({
      ...next,
      backlog: [...work.backlog, pinnedStoryEntry(later, next)],
    })
    .please();
  const frame = await mountReferences(work, {
    detailFile: filesAt(canonicalTexts()),
  });
  await openDependencies();
  await followReference(later.identity);
  await expect.element(retryReference).toBeVisible();

  noteLimit(120);
  frame.queueSnapshot(updated);
  await retryReference.click();

  await expect.element(storyCard(later.title)).toBeVisible();
});
