import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import {
  shortRevision,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { holdAuthenticatedReadsWhere } from "../../dashboard/test-support/holdAuthenticatedReads.ts";
import {
  openUntilRead,
  reloadUntilRead,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  consumer,
  test,
  twoDependencies,
} from "../../dashboard/test-support/storyDependencyFixture.ts";
import {
  storyCard,
  storyInspect,
  storyStart,
} from "../../dashboard/test-support/storyCardControls.ts";
import { expectBadges } from "../../dashboard/test-support/storyCardFacts.ts";

test("malformed and unreadable dependency facts block execution without blocking refinement", async ({
  page,
  origin,
}) => {
  // Story A's Ready seed with both agreements, whose published dependency
  // block is not valid JSON.
  const dependencies = twoDependencies();
  const seed = ".planning/seeds/A.md";
  const revision = await origin.publishRevision({
    message: "Publish malformed dependency facts",
    files: {
      ...dependencies.files,
      [seed]: String(dependencies.files?.[seed]).replace(
        /```json dough-story-dependencies\n[^\n]+/,
        "```json dough-story-dependencies\n{broken",
      ),
    },
  });
  await publishCommittedOrigin(page, {
    repoDir: origin.project,
    revision,
    repository: "terryyin/open-dough",
    follows: true,
  });
  const canonical = await holdAuthenticatedReadsWhere(
    page,
    (query) => query.get("path") === seed && query.get("revision") === revision,
    [],
  );
  await openUntilRead(page);
  const card = storyCard(parts(page).backlog, consumer.title);
  const execution = await storyStart(card, "execution");
  await expect(execution).toBeDisabled();
  await expect(execution).toHaveAccessibleDescription(
    /dependency facts are being read/,
  );
  await expect(await storyStart(card, "refinement")).toBeEnabled();
  canonical.release();
  await expect(card).toContainText(
    "Dependency facts unavailable: Story dependencies: present dependency block is not valid JSON.",
  );
  // The recorded Ready assessment cannot look eligible behind the gap.
  await expectBadges(card, {
    shown: ["Slice planned"],
    absent: ["Ready for execution"],
  });
  await expect(execution).toBeDisabled();
  await expect(execution).toHaveAccessibleDescription(
    /dependency facts could not be read/,
  );
  await expect(await storyStart(card, "refinement")).toBeEnabled();
  const unreadRevision = await origin.publishRevision({
    files: {
      ".planning/observed-change.md": "Force a newly pinned observation.\n",
    },
  });
  const unread = await holdAuthenticatedReadsWhere(
    page,
    (query) =>
      query.get("path") === seed && query.get("revision") === unreadRevision,
    [],
  );
  unread.failWith(
    { error: "Published record is unavailable." },
    { persistent: true },
  );
  await reloadUntilRead(page);
  await expect(parts(page).readRevision).toContainText(
    shortRevision(unreadRevision),
  );
  await expect(card.locator(".dependency-problem")).not.toContainText(
    "not valid JSON",
  );
  await expect(card.locator(".dependency-problem")).toContainText(
    "Dependency facts unavailable",
  );
  // The reload cleared the selection, so the Start is reached again.
  await expect(await storyStart(card, "execution")).toBeDisabled();
  await expect(await storyInspect(card)).toBeEnabled();
});
