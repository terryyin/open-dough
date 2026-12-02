// Three done stories of Open Dough's published done catalog on the mounted
// Board, with each project's review states kept in a case-owned store and done
// record bodies a case may hold or fail, and a done card's Story actions as
// the review state cases operate them.
import { expect } from "vitest";
import { page, type Locator } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import type { DoneRecordReadSource } from "../../src/doneRecordReadSource.ts";
import { OrderedStoryReviewMarks } from "../../src/orderedStoryReviewMarks.ts";
import type { StoryReviewStatesReadSource } from "../../src/storyReviewStatesReadSource.ts";
import type { StoryReviewMark } from "../../src/storyReviewState.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork } from "../navigation/board-work.ts";
import { doneCard } from "../sessions/recently-done-column-page.ts";

export const storyA = { identity: "SEED-501#review-a", title: "Review A" };
export const storyB = { identity: "SEED-502#review-b", title: "Review B" };
export const storyC = { identity: "SEED-503#review-c", title: "Review C" };
export const doneStories = [storyA, storyB, storyC];

// Each project's review states as the machine's local records keep them,
// from the stories `reviewed` lists (marked now, unless a case gives their
// `reviewedAt`), with every change saved in order and marked at the clock.
export function reviewStateStore(
  reviewed: Record<string, string[]> = {},
  markedAt: Record<string, string> = {},
) {
  const now = () => new Date().toISOString();
  const saved = new Map(
    Object.entries(reviewed).map(([project, ids]) => [
      project,
      new Map<string, StoryReviewMark>(
        ids.map((id) => [id, { reviewedAt: markedAt[id] ?? now() }]),
      ),
    ]),
  );
  const serverInstance = "review-state-store";
  let sequence = 0;
  const changes: string[] = [];
  let gate: Promise<void> | undefined;
  const of = (project: string) => {
    const stories = saved.get(project) ?? new Map<string, StoryReviewMark>();
    saved.set(project, stories);
    return stories;
  };
  const read: StoryReviewStatesReadSource = async (project, change) => {
    const stories = of(project);
    if (change !== undefined) {
      const { identity, session, reviewed } = change;
      changes.push(
        `${project} ${identity}${session === undefined ? "" : ` ${session}`} ${String(reviewed)}`,
      );
      const mark = stories.get(identity);
      if (session !== undefined)
        stories.set(identity, {
          ...mark,
          sessions: { ...mark?.sessions, [session]: reviewed },
        });
      else if (reviewed) stories.set(identity, { reviewedAt: now() });
      else stories.delete(identity);
      sequence += 1;
      if (gate !== undefined) await gate;
    }
    return new OrderedStoryReviewMarks({
      stories: Object.fromEntries(stories),
      serverInstance,
      sequence,
    });
  };
  return {
    read,
    changes,
    holdNextChange: () => {
      let release = () => {};
      gate = new Promise<void>((resolve) => {
        release = () => {
          gate = undefined;
          resolve();
        };
      });
      return release;
    },
    reviewed: (project: string) =>
      [...of(project)]
        .filter(([, mark]) => mark.reviewedAt !== undefined)
        .map(([identity]) => identity),
  };
}

// A session of `story` Done `doneAgo` minutes ago.
export const doneSessionOf = (
  story: { identity: string; title: string },
  sessionId: string,
  doneAgo: number,
) =>
  makeMe.aLaunchRecord
    .executing(story)
    .inClaudeSession({ sessionId })
    .launchedAt(minutesAgo(doneAgo + 1))
    .markedDoneAt(minutesAgo(doneAgo))
    .please();

export function reviewBoard({
  answer,
  viewport = { width: 1280, height: 900 },
  markedAt = {},
}: {
  answer?: MachineAnswer;
  viewport?: { width: number; height: number };
  // Open Dough stories already marked reviewed, at each one's `reviewedAt`.
  markedAt?: Record<string, string>;
} = {}) {
  const { done, doneReads } = makeMe.aDoneCatalog
    .holding(
      doneStories.map((story, index) =>
        makeMe.aDoneRecord
          .completed({ ...story, completedAt: minutesAgo(10 + index * 10) })
          .please(),
      ),
    )
    .please();
  const fileOf = (story: typeof storyA) =>
    done.records.find((record) => record.identity === story.identity)
      ?.fileName ?? "";
  const heldBodies = new Map<string, Promise<void>>();
  const failedBodies = new Set<string>();
  const bodies: DoneRecordReadSource = {
    readBodies: async (project, revision, files, signal) => {
      for (const file of files) {
        await heldBodies.get(file);
        if (failedBodies.has(file))
          throw new Error("GitHub did not answer the Done body read.");
      }
      return doneReads.readBodies(project, revision, files, signal);
    },
  };
  const reviewStates = reviewStateStore(
    { "open-dough": Object.keys(markedAt) },
    markedAt,
  );
  const work = boardWork([], { done });
  return {
    reviewed: (project = "open-dough") => reviewStates.reviewed(project),
    changes: reviewStates.changes,
    holdNextChange: reviewStates.holdNextChange,
    holdBody: (story: typeof storyA) => {
      let release = () => {};
      heldBodies.set(
        fileOf(story),
        new Promise((resolve) => {
          release = resolve;
        }),
      );
      return () => {
        heldBodies.delete(fileOf(story));
        release();
      };
    },
    failBody: (story: typeof storyA) => failedBodies.add(fileOf(story)),
    mount: () =>
      mountBoardFrame(
        { ...work, done: { ...done, revision: work.revision } },
        viewport,
        "stories",
        answer === undefined ? {} : { answer },
        { done: bodies, reviewStates: reviewStates.read },
      ),
  };
}

// A done card's Story actions, by its title or, while unread, its identity.
export function reviewCard(name: string) {
  const article = doneCard(name);
  const actions = article.getByRole("group", { name: "Story actions" });
  const row = page.getByRole("group", { name: "Selected story actions" });
  const question = row.getByRole("group", {
    name: "Unreview this story?",
    exact: true,
  });
  // The heading is the card's empty area. Selecting it makes this story the
  // selected story for the following whole-story review action.
  const emptyArea = article.getByRole("heading", { level: 3 }).first();
  return {
    article,
    actions,
    row,
    markAsReviewed: row.getByRole("button", {
      name: "Mark as reviewed",
      exact: true,
    }),
    reviewedButton: row.getByRole("button", {
      name: "Reviewed",
      exact: true,
    }),
    partiallyReviewed: actions.getByText("Partially reviewed", {
      exact: true,
    }),
    cardReviewControl: actions.getByRole("button", {
      name: /^(Mark as reviewed|Reviewed)$/,
    }),
    question,
    cancel: question.getByRole("button", { name: "Cancel", exact: true }),
    confirm: question.getByRole("button", { name: "Unreview", exact: true }),
    emptyArea,
    selected: () => isSelected(article),
    select: async () => {
      await emptyArea.click();
      await expect.poll(() => isSelected(article)).toBe(true);
    },
  };
}

const isSelected = (card: Locator) =>
  card.element().classList.contains("story-card-selected");

// The toolbar review action is as tall as Notes beside it, top-aligned.
export async function expectSitsLikeNotes(
  card: ReturnType<typeof reviewCard>,
  action: Locator,
) {
  await expect.element(action).toBeVisible();
  const notes = card.row.getByRole("button", { name: "Notes", exact: true });
  const box = action.element().getBoundingClientRect();
  const like = notes.element().getBoundingClientRect();
  expect([box.height, box.top]).toEqual([like.height, like.top]);
}

// A toolbar action whose label shows reads its icon above its label.
export function expectIconAboveLabel(action: Locator) {
  const button = action.element();
  const icon = button.querySelector(".icon")?.getBoundingClientRect();
  const label = button
    .querySelector(".dashboard-action-label")
    ?.getBoundingClientRect();
  expect(label?.height).toBeGreaterThan(0);
  expect(icon?.bottom).toBeLessThanOrEqual(label?.top ?? 0);
}
