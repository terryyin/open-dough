import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { mountBoard, reducedBoardMotion } from "./board-mount.ts";
import { boardReading as board } from "./board-reading-page.ts";
import {
  landscape,
  portrait,
  tapWhereShown,
  useTouchScreen,
} from "./board-touch-page.ts";
import { boardWork, story } from "./board-work.ts";
import { compactProject } from "./dashboard-header-reading.ts";
import { storyHideDetail, storyInspect } from "../page-objects/storyActions.ts";

const identity = `SEED-090#${"a-long-anchor-".repeat(6)}end`;
const title = `Keep a title with ${"Uninterruptedlyconcatenated".repeat(5)} and ordinary words readable across the Board`;
const plan = `slice-plans/090-${"readable-".repeat(12)}overview/PLAN.md`;
const longStory = story(title, 90, {
  identity,
  plan: {
    kind: "external",
    recorded: plan,
    url: `https://example.test/${plan}`,
  },
});
const otherStories = [
  story("Read a hosting note", 91),
  story("Keep a source target readable", 92),
];
const blockedStory = story(
  "Queue trunk integration for agents on the same machine",
  8,
  {
    dependencies: { status: "not-recorded", entries: [], blocking: [] },
  },
);

function donePublication() {
  const newest = makeMe.aDoneRecord
    .completed({
      identity: "SEED-038#card-shows-avatar",
      title: "Card shows avatar",
      completedAt: new Date(Date.now() - 120_000).toISOString(),
    })
    .please();
  const older = makeMe.aDoneRecord
    .completed({
      identity: "SEED-039#done-last-week",
      title: "Finish something last week",
      completedAt: new Date(Date.now() - 240_000).toISOString(),
    })
    .please();
  return makeMe.aDoneCatalog.holding([newest, older]).please();
}

function textFitsInCard(part: Element, card: Element) {
  const bounds = card.getBoundingClientRect();
  const range = new Range();
  range.selectNodeContents(part);
  const lines = [...range.getClientRects()];
  return (
    lines.length > 0 &&
    lines.every(
      ({ left, right, height }) =>
        height > 0 && left >= bounds.left - 0.5 && right <= bounds.right + 0.5,
    )
  );
}

test.beforeEach(async () => {
  await useTouchScreen();
  await reducedBoardMotion();
});

test("project and column navigation keep a long story readable and its detail open through rotation", async () => {
  const published = donePublication();
  const openDough = boardWork([...otherStories, blockedStory], {
    taken: [longStory, story("Repair the installer's update report", 59)],
    done: published.done,
  });
  const doughnut = boardWork([], {
    id: "doughnut",
    label: "Doughnut",
    taken: [],
  });
  const another = boardWork([], {
    id: "read-another",
    label: "Another configured project",
    taken: [],
  });
  await mountBoard(
    [openDough, doughnut, another],
    portrait,
    {},
    {
      done: published.doneReads,
    },
  );
  await board.shows(["Backlog"], ["Taken 2 entries"]);
  await compactProject.selectOptions("doughnut");
  await expect
    .element(
      board
        .column("Backlog")
        .getByText("No Backlog entries are recorded.", { exact: true }),
    )
    .toBeVisible();
  await compactProject.selectOptions("open-dough");
  await expect
    .poll(() => board.column("Backlog").getByRole("article").elements().length)
    .toBe(3);

  await tapWhereShown(board.control("Taken").element());
  await board.shows(
    ["Taken"],
    ["Backlog 3 entries", "Recently done 2 entries"],
  );
  const card = board
    .column("Taken")
    .getByRole("article", { name: title, exact: true });
  const heading = card.getByRole("heading", { name: title, exact: true });
  await expect.element(heading).toBeVisible();
  expect(textFitsInCard(heading.element(), card.element())).toBe(true);
  const inspect = (await storyInspect(card)).element();
  inspect.scrollIntoView({ block: "nearest" });
  await tapWhereShown(inspect);
  const detail = card.getByRole("region", { name: `Detail for ${title}` });
  await expect.element(detail).toBeVisible();
  const parts = [
    heading,
    detail.getByText(identity, { exact: true }),
    detail.getByText(plan, { exact: true }),
  ];
  for (const part of parts) {
    const rendered = part.element();
    rendered.scrollIntoView({ block: "center" });
    await expect.poll(() => board.inReadingRoom(rendered)).toBe(true);
  }
  const hide = await storyHideDetail(card);
  const twoColumnWidth =
    48 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  for (const size of [
    portrait,
    landscape,
    { width: 768, height: 1024 },
    portrait,
  ]) {
    await page.viewport(size.width, size.height);
    // The Board's scrolling content can be narrower than the viewport.
    if (board.width() >= twoColumnWidth)
      await board.shows(["Taken", "Recently done"], ["Backlog 3 entries"]);
    else
      await board.shows(
        ["Taken"],
        ["Backlog 3 entries", "Recently done 2 entries"],
      );
    await expect.element(hide).toHaveAttribute("aria-expanded", "true");
    for (const part of parts)
      await expect
        .poll(() => textFitsInCard(part.element(), card.element()))
        .toBe(true);
  }
  const show = hide.element();
  show.scrollIntoView({ block: "nearest" });
  await tapWhereShown(show);
  await expect.element(detail).not.toBeInTheDocument();
  await expect.element(await storyInspect(card)).toHaveFocus();

  await tapWhereShown(board.control("Recently done").element());
  await board.shows(["Recently done"], ["Taken 2 entries"]);
  const done = board
    .column("Recently done")
    .getByRole("article", { name: "Card shows avatar" });
  await expect.element(done).toBeVisible();
  expect(
    textFitsInCard(done.getByRole("heading").element(), done.element()),
  ).toBe(true);
  await tapWhereShown(board.control("Taken").element());
  await board.shows(
    ["Taken"],
    ["Backlog 3 entries", "Recently done 2 entries"],
  );
  await expect.element(compactProject).toHaveValue("open-dough");
});
