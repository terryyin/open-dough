// Taken and Recently done cards render no whole-story Review changes. The
// toolbar owns that entry. Slice 1's specs own when it is offered and what
// it opens.

import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardReading } from "../navigation/board-reading-page.ts";
import { boardWork, defaultTakenStory } from "../navigation/board-work.ts";
import { doneCard } from "../sessions/recently-done-column-page.ts";

const done = {
  identity: "SEED-418#done",
  title: "Review a Recently done story",
};

test("Taken and Recently done cards render no Review changes", async () => {
  const catalog = makeMe.aDoneCatalog
    .holding([
      makeMe.aDoneRecord
        .completed({ ...done, completedAt: minutesAgo(30) })
        .please(),
    ])
    .please();
  await mountBoardFrame(
    boardWork([], { done: catalog.done }),
    { width: 1280, height: 900 },
    "stories",
    {},
    { done: catalog.doneReads },
  );
  const taken = boardReading
    .column("Taken")
    .getByRole("article", { name: defaultTakenStory.title, exact: true });
  const recentlyDone = doneCard(done.title);
  await expect.element(taken).toBeVisible();
  await expect.element(recentlyDone).toBeVisible();
  for (const card of [taken, recentlyDone]) {
    await expect
      .element(
        card.getByRole("button", { name: "Review changes", exact: true }),
      )
      .not.toBeInTheDocument();
  }
});
