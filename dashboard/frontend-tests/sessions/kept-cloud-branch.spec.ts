// Why a closed story's cloud branch is still on origin, as its session entry
// says on the Story card and in Recently done.
import { expect, test } from "vitest";
import type { Locator } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { HostedLaunch } from "../../src/hostedLaunch.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork } from "../navigation/board-work.ts";
import { heldSessions } from "./recently-done-column-page.ts";
import {
  mountSessionCards,
  readyStory,
  revealPage,
  sessionsReading,
  workingSession,
} from "./session-card-mount.ts";
import { cardSession } from "./session-card-page.ts";

const branch = `claude/${"find-every-atlas-in-the-library-".repeat(4)}5jc5af`;
const answer = `Branches are kept for audit, see https://example.test/${"policy".repeat(20)} (pre-receive hook declined)`;

type BranchState = Omit<HostedLaunch, "id">;
const unmerged: BranchState = {
  stays: { kind: "unmerged", branch, trunk: "main" },
};
const refused: BranchState = { stays: { kind: "refused", branch, answer } };
const reasons: [string, BranchState, string][] = [
  [
    "commits trunk lacks",
    unmerged,
    `Branch ${branch} stays on origin: it holds commits main lacks.`,
  ],
  [
    "a refused deletion",
    refused,
    `Branch ${branch} could not be deleted from origin: ${answer}`,
  ],
];

const cloudSession = (state: BranchState) =>
  makeMe.aLaunchRecord
    .executing(readyStory)
    .inClaudeSession({ cloud: "session_atlas" })
    .asHostedLaunch({
      launch: "f441ec7e-5957-456e-b505-1c640003cc1c",
      revision: "a".repeat(40),
      ...state,
    });

const line = (entry: Locator) => entry.getByText(/^Branch /);

async function expectReason(entry: Locator, words: string) {
  await expect.element(line(entry)).toBeVisible();
  expect(line(entry).element().textContent).toBe(words);
  await expect
    .element(entry.getByText(branch, { exact: true }))
    .toHaveProperty("tagName", "CODE");
  // The long name and answer wrap inside the entry.
  const { scrollWidth, clientWidth } = entry.element();
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

async function mountDone(state: BranchState) {
  const catalog = makeMe.aDoneCatalog
    .holding([
      makeMe.aDoneRecord
        .completed({ ...readyStory, completedAt: minutesAgo(5) })
        .please(),
    ])
    .please();
  await mountBoardFrame(
    boardWork([], { done: catalog.done }),
    { width: 1280, height: 900 },
    "stories",
    {
      answer: makeMe.aMachineAnswer
        .observingDone(
          cloudSession(state)
            .launchedAt(minutesAgo(60))
            .markedDoneAt(minutesAgo(4))
            .please(),
        )
        .please(),
    },
    { done: catalog.doneReads },
  );
  const entry = heldSessions(readyStory.title);
  await expect.element(entry).toBeVisible();
  return entry;
}

test.each(reasons)(
  "the open Story card's session says why its branch stays until it is gone: %s",
  async (...[, state, words]) => {
    const machine = await mountSessionCards({
      reading: sessionsReading(
        "kept",
        workingSession(cloudSession(state).please()),
      ),
    });
    const { entry } = cardSession();
    await expectReason(entry, words);

    const reveal = revealPage();
    machine.answerWith(
      sessionsReading(
        "settled",
        workingSession(cloudSession({ settled: true }).please()),
      ),
    );
    reveal();
    await expect.element(line(entry)).not.toBeInTheDocument();
    await expect.element(entry).toBeVisible();
  },
);

test.each(reasons)(
  "a Recently done session says why its branch stays: %s",
  async (...[, state, words]) => {
    await expectReason(await mountDone(state), words);
  },
);

test("a Recently done session whose branch is gone says nothing of it", async () => {
  await expect
    .element(line(await mountDone({ settled: true })))
    .not.toBeInTheDocument();
});
