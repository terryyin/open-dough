// Inspection belongs to each card: Inspect story opens and closes only its
// card's detail, several details stay open together, and neither inspecting
// nor following a dependency's story reference (which reveals the supplier
// with its detail open) changes the selected story. The dependency disclosure
// and link do not select their card.

import { direction } from "../../Distribution/tests/support/product-backlog-fixture.mjs";
import {
  queuedReadyRepository,
  roughStoryC,
  storyB,
} from "../../Distribution/tests/support/queued-repository.mjs";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  consumer,
  test,
  twoDependencies,
} from "../../dashboard/test-support/storyDependencyFixture.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { pausePageClock } from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  inspectionToggle,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  emptyArea,
  expectInspected,
  expectSelected,
} from "../../dashboard/test-support/storyCardSelection.ts";
import {
  followReference,
  openDependencies,
} from "../../dashboard/test-support/storyReference.ts";

// Story A waits on Story B and needs a decision about Story C, the second
// supplier, queued as a third card; Story A is not ready for an unrelated
// reason.
test.use({
  originRepository: queuedReadyRepository()
    .withRevision("dependencies", {
      ...twoDependencies({
        assessment: "not-ready",
        reasons: ["Unrelated consumer design decision remains."],
      }),
      backlog: { direction, queued: [consumer, storyB, roughStoryC] },
    })
    .please(),
});

test("Inspect story and a dependency reference open details beside each other without changing the selected story", async ({
  page,
  origin,
}) => {
  const revision = (await origin.originGit("rev-parse", "main")).trim();
  await publishCommittedOrigin(page, {
    repoDir: origin.project,
    revision,
    repository: "terryyin/open-dough",
    follows: true,
  });
  await pausePageClock(page);
  await openUntilRead(page);
  const { backlog } = parts(page);
  const [a, b, c] = [
    storyCard(backlog, consumer.title),
    storyCard(backlog, "Story B"),
    storyCard(backlog, "Story C"),
  ];

  await test.step("the row's Inspect story opens and closes the selected story's detail, and several details stay open", async () => {
    await (await inspectionToggle(a)).click();
    await expectInspected(a, true);
    await expectSelected(a, true);
    const inspectB = await inspectionToggle(b);
    await inspectB.click();
    await expect(inspectB).toHaveAttribute("aria-expanded", "true");
    await expectInspected(b, true);
    await expectSelected(b, true);
    await inspectB.click();
    await expect(inspectB).toHaveAttribute("aria-expanded", "false");
    await expectInspected(b, false);
    await expectInspected(a, true);
  });

  await test.step("with Story C selected, its detail opens beside A's and C stays selected", async () => {
    await emptyArea(c).click();
    await expectSelected(c, true);
    await (await inspectionToggle(c)).click();
    await expectInspected(a, true);
    await expectInspected(c, true);
    await expectSelected(c, true);
  });

  await test.step("Story A's reference to Story B opens B's detail, keeps A and C open, and leaves C selected", async () => {
    await openDependencies(a);
    await expectSelected(a, false);
    await followReference(a, "Story B");
    await expect(b).toBeFocused();
    for (const each of [a, b, c]) await expectInspected(each, true);
    await expectSelected(b, false);
    await expectSelected(a, false);
    await expectSelected(c, true);
  });
});
