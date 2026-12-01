// Recently done lists the stories done recently, by the done records
// published beside the backlog at the snapshot's revision, among this
// machine's sessions for the project, in one newest-first list: a done story
// by when it was done and a session by when it was launched. A done card
// names its title, completion time, developer, and the agent with its host
// when recorded; a record older than the shared 30-day window is left out.
// Which records there are, and when each was done, is the done catalog
// published beside them, and only the records of the stories shown are read.
// The Git origin publishes the files ../../dashboard/test-support/recentlyDoneRecords.ts
// declares; the synthetic `claude` (./fixtures/fake-claude) lists the kept
// sessions. The local read boundary, the shared done-record reader, and the
// page decide everything shown. What the column says of records it cannot
// read is ./recently-done-record-gaps.spec.ts. That a done card holds its
// story's sessions is
// ../../dashboard/frontend-tests/sessions/recently-done-story-card-sessions-mount.spec.ts.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { fixtureCommitter } from "../../dashboard/test-support/support/publishedOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import {
  expectMembership,
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  doneReadsAt,
  noteDoneReads,
} from "../../dashboard/test-support/recentlyDoneReads.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import { doneStories } from "../../dashboard/test-support/recentlyDoneRecords.ts";
import { hostDescriptions } from "../../dashboard/src/hostDescription.ts";
import {
  expectEntries,
  sessionsOutsideDoneStories,
} from "../../dashboard/test-support/recentlyDoneColumn.ts";

// The card's scan line: agent, developer, and the host's name, when recorded.
function recordedCredit(story: {
  readonly agent?: string;
  readonly developer: string;
  readonly host?: keyof typeof hostDescriptions;
}): string {
  return [
    story.agent,
    story.developer,
    story.host === undefined ? undefined : hostDescriptions[story.host].name,
  ]
    .filter((part): part is string => part !== undefined)
    .join(" · ");
}

test("Recently done lists published Done stories, newest first, with each card's facts", async ({
  afterGitHubStops,
  page,
  dashboard,
}) => {
  const now = Date.now();
  keepLaunchRecords(
    dashboard,
    sessionsOutsideDoneStories(dashboard, now, { adHoc: true }),
  );
  noteDoneReads(page);
  const publication = doneStories.published(now);
  const {
    revisions: { published: revision },
  } = await publishCommittedFileHistory(
    page,
    makeMe.aRepository
      .withCheckoutIdentity(fixtureCommitter)
      .withRevision("published", { backlog: null, files: publication.files })
      .please(),
    {
      repository: publication.repository,
      trunk: "published",
      afterGitHubStops,
    },
  );
  await page.goto("/");
  await expectMembership(page, {
    taken: [],
    backlog: [doneStories.queued.title],
  });
  const { recentlyDone: recent } = parts(page);
  const card = (title: string) =>
    recent.getByRole("article", { name: title, exact: true });

  await test.step("Done stories order by completion, and the queued story's open session stays on its card", async () => {
    await expectEntries(recent, [
      doneStories.executed.title,
      doneStories.removed.title,
    ]);
    await expect(sessionEntriesIn(parts(page).backlog)).toHaveCount(1);
  });

  await test.step("a done card names its title, completion time, developer, and agent with host", async () => {
    const done = card(doneStories.executed.title);
    await expect(done.getByRole("heading", { level: 3 })).toHaveText(
      doneStories.executed.title,
    );
    await expect(done).toContainText(doneStories.executed.identity);
    await expect(credit(done).line).toHaveText(
      recordedCredit(doneStories.executed),
    );
    await expect(credit(done).portrait).toHaveCount(1);
    await expect(done).toContainText("Done");
    expect(
      Date.parse((await done.locator("time").getAttribute("datetime")) ?? ""),
    ).toBe(now - doneStories.executed.completedBefore);
  });

  await test.step("a card whose record names no agent shows its developer and no agent", async () => {
    const done = card(doneStories.removed.title);
    await expect(credit(done).line).toHaveText(
      recordedCredit(doneStories.removed),
    );
    await expect(credit(done).portrait).toHaveCount(0);
    await expect(done).not.toContainText(/-chan|Claude Code|Codex|Cursor/);
  });

  await test.step("a record completed 31 days before is not shown or read: only the done catalog and the shown stories' records are read", async () => {
    await expect(recent).not.toContainText(doneStories.expired.title);
    await expect(recent).not.toContainText(/could not be read|unreadable/);
    const read = doneReadsAt(page, revision);
    expect(read.toSorted()).toEqual(
      [
        doneStories.catalogPath,
        doneStories.executed.recordPath,
        doneStories.removed.recordPath,
      ].toSorted(),
    );
  });
});
