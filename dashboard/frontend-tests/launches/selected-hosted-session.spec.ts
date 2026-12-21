// A session hosted on claude.ai opens by its saved address wherever a session
// here would open its terminal: the selected story's actions, the Sessions
// sidebar and a completed story's card. The journey that follows the link is
// ../../../e2e/launches/agent-launch-cloud-claude-return.spec.ts.
import { expect, test } from "vitest";
import { page, type Locator } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import { isCloudSession } from "../../src/hostSession.ts";
import type { LaunchRecord } from "../../src/launchRecord.ts";
import type { WorkEntry } from "../../src/publishedWork.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import {
  selectedStoryAction,
  selectedStoryLink,
  selectedStoryStart,
} from "../page-objects/storyActions.ts";
import { doneCard } from "../sessions/recently-done-column-page.ts";

const hosted = "session_01Hosted";
const address = `https://claude.ai/code/${hosted}`;
const wide = { width: 2400, height: 900 };
const entry = story("Return to the hosted session", 951);

const openOnWeb = selectedStoryLink("Open on claude.ai");
const openTerminal = selectedStoryAction("Open terminal");
const followUp = selectedStoryAction("Follow up");

const refining = (minute: number) =>
  makeMe.aLaunchRecord.refining(entry).launchedAt(minutesAgo(minute));
const inCloud = (minute: number) =>
  refining(minute).inClaudeSession({ cloud: hosted }).please();
// No host on this machine observes a hosted session.
const observed = (record: LaunchRecord) => {
  const launch = makeMe.anObservedLaunch.of(record);
  return isCloudSession(record.session)
    ? launch.withSessionState(makeMe.aSessionState.unknown().please()).please()
    : launch
        .withSessionState(makeMe.aSessionState.loaded("working").please())
        .please();
};
const here = (minute: number) =>
  refining(minute).inClaudeSession({ sessionId: "here" }).please();

async function mountSelected(
  records: readonly LaunchRecord[],
  columns: { queued?: WorkEntry[]; taken?: WorkEntry[] },
) {
  await mountBoardFrame(
    boardWork(columns.queued ?? [], { taken: columns.taken ?? [] }),
    wide,
    "stories",
    {
      answer: makeMe.aMachineAnswer
        .observing(...records.map(observed))
        .please(),
    },
  );
  await boardReading.selectStory(entry.title);
}

async function expectOpensHostedSession(link: Locator) {
  await expect.element(link).toHaveAttribute("href", address);
  await expect.element(link).toHaveAttribute("target", "_blank");
  await expect.element(link).toHaveAttribute("rel", "noopener noreferrer");
}

const cardSessions = () =>
  storyCard(entry.title).getByRole("list", { name: "Sessions" });

async function sessionActionNames() {
  const session = cardSessions();
  await session.getByRole("button", { name: "More session actions" }).click();
  return session
    .getByRole("button")
    .all()
    .map((button) => button.element().textContent);
}

test("a Backlog story refined on claude.ai offers its address in place of its Starts, marked done or deleted only here", async () => {
  await mountSelected([inCloud(5)], { queued: [entry] });
  await expectOpensHostedSession(openOnWeb);
  await expect
    .element(selectedStoryStart("refinement"))
    .not.toBeInTheDocument();
  await expect
    .element(cardSessions().getByText(/Hosted session/))
    .toBeVisible();
  expect(await sessionActionNames()).toEqual([
    "",
    "Mark as done",
    "Delete record…",
  ]);
  await expect.element(openTerminal).not.toBeInTheDocument();
});

test("a Codex Cloud thread on a Backlog story is still not marked done here", async () => {
  await mountSelected(
    [refining(5).inCodexSession({ cloud: "thread" }).please()],
    { queued: [entry] },
  );
  await expect.element(cardSessions()).toBeVisible();
  expect(await sessionActionNames()).not.toContain("Mark as done");
});

test("a Taken story's newer hosted session takes the place of one here", async () => {
  await mountSelected([here(9), inCloud(5)], { taken: [entry] });
  await expectOpensHostedSession(openOnWeb);
  await expect.element(openTerminal).not.toBeInTheDocument();
});

test("a newer session here takes the hosted one's place in the row, and the sidebar still links the hosted one", async () => {
  await mountSelected([inCloud(9), here(5)], { taken: [entry] });
  await expect.element(openTerminal).toBeVisible();
  await expect.element(openOnWeb).not.toBeInTheDocument();
  await page.getByRole("button", { name: "Sessions", exact: true }).click();
  const sidebar = page.getByRole("complementary", { name: "Sessions sidebar" });
  await expectOpensHostedSession(
    sidebar.getByRole("link", { name: "Open on claude.ai" }),
  );
});

test("a hosted session alone keeps a Taken story from offering Follow up", async () => {
  await mountSelected([inCloud(5)], { taken: [entry] });
  await expectOpensHostedSession(openOnWeb);
  await expect.element(followUp).not.toBeInTheDocument();
});

test("while the selected story starts here, its hosted session's link is withheld and described by the startup", async () => {
  const starting = makeMe.anAttemptObservation
    .of(
      makeMe.anAcceptedAttempt
        .executing({ ...entry, source: "open-dough" })
        .please(),
    )
    .owned(true)
    .running(true)
    .please();
  await mountBoardFrame(boardWork([], { taken: [entry] }), wide, "stories", {
    answer: makeMe.aMachineAnswer
      .answeringAttempts(starting)
      .observing(observed(inCloud(5)))
      .please(),
  });
  await boardReading.selectStory(entry.title);
  await expect.element(openOnWeb).toHaveAttribute("aria-disabled", "true");
  await expect.element(openOnWeb).not.toHaveAttribute("href");
  await expect
    .element(openOnWeb)
    .toHaveAccessibleDescription(/Starting execution in Claude Code…/);
});

const done = { identity: "SEED-952#done", title: "Finished in the cloud" };
const executed = () =>
  makeMe.aLaunchRecord.executing(done).launchedAt(minutesAgo(60));

async function mountDone(record: LaunchRecord) {
  const catalog = makeMe.aDoneCatalog
    .holding([
      makeMe.aDoneRecord
        .completed({ ...done, completedAt: minutesAgo(10) })
        .please(),
    ])
    .please();
  const work = boardWork([], { done: catalog.done });
  await mountBoardFrame(
    { ...work, done: { ...catalog.done, revision: work.revision } },
    wide,
    "stories",
    { answer: makeMe.aMachineAnswer.observing(observed(record)).please() },
    { done: catalog.doneReads },
  );
}

async function expectDoneStoryOffersNoFollowUp() {
  await boardReading.selectStory(done.title);
  await expect.element(selectedStoryAction("Notes")).toBeVisible();
  await expect.element(followUp).not.toBeInTheDocument();
}

test("a completed story's card links its hosted session, and neither it nor the story offers Follow up", async () => {
  await mountDone(executed().inClaudeSession({ cloud: hosted }).please());
  const card = doneCard(done.title);
  await expectOpensHostedSession(
    card.getByRole("link", { name: "Open on claude.ai" }),
  );
  await expect
    .element(card.getByRole("button", { name: /^Follow up/ }))
    .not.toBeInTheDocument();
  await expectDoneStoryOffersNoFollowUp();
});

test("a completed story whose Codex Cloud session still opens here offers no Follow up", async () => {
  await mountDone(executed().inCodexSession({ cloud: "thread" }).please());
  await expect
    .element(
      doneCard(done.title).getByRole("button", { name: "Open terminal" }),
    )
    .toBeVisible();
  await expectDoneStoryOffersNoFollowUp();
});

const cursorId = "bc-6934edc8-e7ce-46c4-90ab-33200a4f0225";
const cursorAddress = `https://cursor.com/agents/${cursorId}`;
const cursorSession = { cloud: cursorId, branch: "cursor/provider" };

async function expectCloudAgent(link: Locator) {
  await expect.element(link).toHaveAttribute("href", cursorAddress);
  await expect.element(link).toHaveAttribute("target", "_blank");
}

test("a cursor cloud agent opens at its address, shows its branch, and offers no terminal or stop", async () => {
  await mountSelected([refining(5).inCursorSession(cursorSession).please()], {
    queued: [entry],
  });
  await expectCloudAgent(selectedStoryLink("Open cloud agent"));
  await expect.element(openTerminal).not.toBeInTheDocument();
  await expect.element(selectedStoryAction("Stop")).not.toBeInTheDocument();
  const sessions = cardSessions();
  await expect
    .element(sessions.getByText("cursor/provider", { exact: true }))
    .toBeVisible();
  await expect
    .element(sessions.getByText("main", { exact: true }))
    .not.toBeInTheDocument();
  await page.getByRole("button", { name: "Sessions", exact: true }).click();
  await expectCloudAgent(
    page
      .getByRole("complementary", { name: "Sessions sidebar" })
      .getByRole("link", { name: "Open cloud agent" }),
  );
  await mountDone(executed().inCursorSession(cursorSession).please());
  const card = doneCard(done.title);
  await expectCloudAgent(card.getByRole("link", { name: "Open cloud agent" }));
  for (const name of ["Open terminal", "Stop"]) {
    await expect
      .element(card.getByRole("button", { name }))
      .not.toBeInTheDocument();
  }
});
