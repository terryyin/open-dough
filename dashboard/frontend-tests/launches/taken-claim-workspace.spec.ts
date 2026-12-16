// A Taken story's card that says this dashboard holds no session for the story
// (`./taken-no-session-here.spec.ts`) also names the local worktrees holding
// its claim (`../../src/NoSessionHere.tsx`).

import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { storyCard } from "../navigation/board-reading-page.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { box, noSidewaysScroll, phone } from "./launch-layout-page.ts";

const claimed = story("Repair the main CI failure", 972);
const other = story("Follow the plain Taken story", 973);

const claim = {
  identity: claimed.identity,
  workspace: ".worktrees/b",
  branch: "claude/b",
};
const otherClaim = {
  identity: other.identity,
  workspace: ".worktrees/other",
  branch: "claude/other",
};

const mountHolding = (
  workspaces: Parameters<typeof makeMe.aMachineAnswer.holdingWorkspaces>,
  viewport = { width: 2400, height: 900 },
) =>
  mountBoardFrame(
    boardWork([], { taken: [claimed, other] }),
    viewport,
    "stories",
    {
      answer: makeMe.aMachineAnswer.holdingWorkspaces(...workspaces).please(),
    },
  );

const cueOn = ({ title }: typeof claimed, words: RegExp = /^No session here/) =>
  storyCard(title).getByText(words);

test("a Taken story with no session here names the workspace and branch holding its claim", async () => {
  await mountHolding([claim]);
  await expect
    .element(
      cueOn(
        claimed,
        /^No session here\b.* workspace \.worktrees\/b on branch claude\/b$/,
      ),
    )
    .toBeVisible();
});

test("a Taken story whose claim several worktrees hold names each of them", async () => {
  await mountHolding([
    claim,
    { ...claim, workspace: ".worktrees/b-again", branch: "claude/b-again" },
  ]);
  await expect
    .element(
      cueOn(
        claimed,
        /^No session here\b.* workspace \.worktrees\/b on branch claude\/b,.* workspace \.worktrees\/b-again on branch claude\/b-again$/,
      ),
    )
    .toBeVisible();
});

test.for([
  { holds: "another story's claim", workspaces: [otherClaim] },
  {
    holds: "the same identity's claim in another project",
    workspaces: [otherClaim, { ...claim, source: "pygardon" }],
  },
])(
  "a Taken story with no session here names no worktree that holds $holds",
  async ({ workspaces }) => {
    await mountHolding(workspaces);
    // The answer's worktrees are on the Board.
    await expect
      .element(
        cueOn(other, /workspace \.worktrees\/other on branch claude\/other$/),
      )
      .toBeVisible();
    await expect.element(cueOn(claimed, /^No session here$/)).toBeVisible();
  },
);

test("at phone width a long workspace and branch wrap inside the Taken story's card", async () => {
  const name =
    "repair_the_main_ci_failure_that_keeps_every_publication_waiting";
  await mountHolding(
    [
      {
        ...claim,
        workspace: `/Users/developer/worktrees/${name}`,
        branch: `developer/${name}`,
      },
    ],
    phone.portrait,
  );
  const card = storyCard(claimed.title);
  const cue = cueOn(claimed, new RegExp(`on branch developer/${name}$`));
  await expect.element(cue).toBeVisible();
  noSidewaysScroll(card);
  expect(box(cue).right).toBeLessThanOrEqual(box(card).right);
  expect(box(card).width).toBeLessThanOrEqual(phone.portrait.width);
});
