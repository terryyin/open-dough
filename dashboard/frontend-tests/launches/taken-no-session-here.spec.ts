// A Taken story's card says when this dashboard holds no session for the
// story (`../../src/NoSessionHere.tsx`). A case where a card says nothing also
// shows another Taken card that does, or the session, note or status that
// speaks for the story, so the machine's answer is on the Board.

import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import {
  mountBoardFrame,
  type BoardFrameMachine,
} from "../navigation/board-frame-mount.ts";
import { changingBoardMachine } from "../navigation/changing-board-machine.ts";
import { storyCard } from "../navigation/board-reading-page.ts";
import { boardWork, story } from "../navigation/board-work.ts";

const claimed = story("Repair the main CI failure", 972);
const unheld = story("Follow the plain Taken story", 973);
const queued = story("Start in the plan's Trunk Mode", 971);

const mountBoard = (
  machine: BoardFrameMachine,
  options?: Parameters<typeof mountBoardFrame>[4],
) =>
  mountBoardFrame(
    boardWork([queued], { taken: [claimed, unheld] }),
    { width: 2400, height: 900 },
    "stories",
    machine,
    options,
  );

const cueOn = ({ title }: typeof claimed) =>
  storyCard(title).getByText("No session here", { exact: true });
const sessionOn = ({ title }: typeof claimed) =>
  storyCard(title).getByRole("article", { name: /session$/ });

const executing = (entry: typeof claimed) =>
  makeMe.aLaunchRecord
    .executing(entry)
    .inClaudeSession({ sessionId: "execution" });

test("a Taken story claimed inside another story's Done launch says it has no session here, and the launch's own story does not", async () => {
  await mountBoard({
    answer: makeMe.aMachineAnswer
      .observingDone(
        makeMe.aLaunchRecord
          .refining(queued)
          .inClaudeSession({ sessionId: "claiming" })
          .markedDone()
          .please(),
      )
      .please(),
  });
  await expect.element(cueOn(claimed)).toBeVisible();
  await expect.element(cueOn(queued)).not.toBeInTheDocument();
});

test("a Backlog story with no session says nothing about it", async () => {
  await mountBoard({ answer: makeMe.aMachineAnswer.please() });
  await expect.element(cueOn(claimed)).toBeVisible();
  await expect.element(storyCard(queued.title)).toBeVisible();
  await expect.element(cueOn(queued)).not.toBeInTheDocument();
});

test("a Taken story whose only session is marked Done says it has no session here", async () => {
  await mountBoard({
    answer: makeMe.aMachineAnswer
      .observingDone(executing(claimed).markedDone().please())
      .please(),
  });
  await expect.element(cueOn(claimed)).toBeVisible();
});

test("a Taken story with an open session does not say it has none", async () => {
  await mountBoard({
    answer: makeMe.aMachineAnswer
      .observingOpen(executing(claimed).please())
      .please(),
  });
  await expect.element(sessionOn(claimed)).toBeVisible();
  await expect.element(cueOn(unheld)).toBeVisible();
  await expect.element(cueOn(claimed)).not.toBeInTheDocument();
});

test("a Taken story whose start is kept says only that it started here", async () => {
  await mountBoard({
    answer: makeMe.aMachineAnswer
      .keepingStarts({
        host: "claude",
        workflow: "execution",
        source: "open-dough",
        identity: claimed.identity,
        workspace: "/tmp/taken-no-session-here",
        branch: "claude/kept",
      })
      .please(),
  });
  await expect
    .element(
      storyCard(claimed.title).getByText("Started here, no session yet", {
        exact: true,
      }),
    )
    .toBeVisible();
  await expect.element(cueOn(unheld)).toBeVisible();
  await expect.element(cueOn(claimed)).not.toBeInTheDocument();
});

test("a Taken story whose startup is under way does not say it has no session", async () => {
  await mountBoard({
    answer: makeMe.aMachineAnswer
      .answeringAttempts(
        makeMe.anAttemptObservation
          .of(
            makeMe.anAcceptedAttempt
              .executing({ ...claimed, source: "open-dough" })
              .please(),
          )
          .owned(true)
          .running(true)
          .please(),
      )
      .please(),
  });
  await expect
    .element(
      storyCard(claimed.title).getByText("Starting execution in Claude Code…"),
    )
    .toBeVisible();
  await expect.element(cueOn(unheld)).toBeVisible();
  await expect.element(cueOn(claimed)).not.toBeInTheDocument();
});

test("a Taken story says it has no session here only once this machine's sessions are read", async () => {
  let answerRead = () => {};
  const answered = new Promise<void>((resolve) => {
    answerRead = resolve;
  });
  const answer = {
    ...makeMe.aMachineAnswer.please(),
    revision: "m".repeat(40),
  };
  await mountBoard(
    { read: () => answered.then(() => answer) },
    { awaitSessionsRead: false },
  );
  await expect
    .element(
      storyCard(claimed.title).getByText(
        /^Unavailable until this dashboard reads/,
      ),
    )
    .toBeInTheDocument();
  await expect.element(cueOn(claimed)).not.toBeInTheDocument();

  answerRead();
  await expect.element(cueOn(claimed)).toBeVisible();
});

test("a Taken story does not say it has no session while this machine's launch attempts cannot be read", async () => {
  await mountBoard({
    answer: makeMe.aMachineAnswer
      .withUnreadableAttempts()
      .observingOpen(executing(unheld).please())
      .please(),
  });
  await expect.element(sessionOn(unheld)).toBeVisible();
  await expect.element(cueOn(claimed)).not.toBeInTheDocument();
});

test("a Taken story stops saying it has no session here when its Follow up's session opens", async () => {
  const followUp = {
    story: {
      identity: claimed.identity,
      revision: "a".repeat(40),
      status: "taken",
    },
  } as const;
  // The Follow up still starting prompts the page's next read.
  const { machine, answer } = changingBoardMachine(
    makeMe.aMachineAnswer
      .answeringAttempts(
        makeMe.anAttemptObservation
          .of(makeMe.anAcceptedAttempt.adHoc({ followUp }).please())
          .owned(true)
          .running(true)
          .please(),
      )
      .please(),
  );
  await mountBoard(machine);
  await expect.element(cueOn(claimed)).toBeVisible();

  answer(
    makeMe.aMachineAnswer
      .observingOpen(
        makeMe.aLaunchRecord
          .adHoc({
            title: "Check the claim",
            storyIdentity: claimed.identity,
            followUp,
          })
          .inClaudeSession({ sessionId: "follow-up" })
          .please(),
      )
      .please(),
  );
  await expect.element(sessionOn(claimed)).toBeVisible();
  await expect.element(cueOn(claimed)).not.toBeInTheDocument();
});
