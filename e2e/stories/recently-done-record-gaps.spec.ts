// Recently done says what it could not read of the published done records:
// a revision with no done records lists the sessions as before; a done-record
// read that fails is said, and each malformed record is named by its file
// with its problem, while the sessions are still listed. A done catalog that
// does not describe the records beside it is said with its `catalog-done`
// repair, and no record is read. Each step publishes its own revision of the
// files ../../dashboard/test-support/recentlyDoneRecords.ts and
// ../../dashboard/test-support/recentlyDoneReadFailures.ts declare; the
// synthetic `claude` (./fixtures/fake-claude) lists the kept sessions. The
// listing itself is ./recently-done-stories.spec.ts.

import type { Page } from "@playwright/test";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { fixtureCommitter } from "../../dashboard/test-support/support/publishedOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import type { RevisionFacts } from "../../Distribution/tests/support/repositoryTestData.mjs";
import {
  columnCountOf,
  expectMembership,
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  failFirstDoneRead,
  isDoneCatalog,
  noteDoneReads,
  recordsAskedAt,
} from "../../dashboard/test-support/recentlyDoneReads.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import { doneStories } from "../../dashboard/test-support/recentlyDoneRecords.ts";
import { doneStoryReadFailures } from "../../dashboard/test-support/recentlyDoneReadFailures.ts";
import {
  expectEntries,
  sessionsOutsideDoneStories,
} from "../../dashboard/test-support/recentlyDoneColumn.ts";

// Commits `files` alone as the fixture committer's one trunk commit of
// `repository`, which the project then serves; returns that revision.
async function publishDoneFiles(
  page: Page,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
  {
    repository,
    files,
  }: Required<Pick<RevisionFacts, "files">> & {
    repository: string;
  },
) {
  const { revisions } = await publishCommittedFileHistory(
    page,
    makeMe.aRepository
      .withCheckoutIdentity(fixtureCommitter)
      .withRevision("published", { backlog: null, files })
      .please(),
    { repository, trunk: "published", afterGitHubStops },
  );
  return revisions.published;
}

test("missing and malformed Done records show their respective gaps while open sessions keep their own story card", async ({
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
  const { recentlyDone: recent } = parts(page);

  await test.step("no Done record directory: no Done story cards, with no error", async () => {
    await publishDoneFiles(
      page,
      afterGitHubStops,
      doneStories.publishedWithoutRecords(),
    );
    await page.goto("/");
    await expectMembership(page, {
      taken: [],
      backlog: [doneStories.queued.title],
    });
    await expectEntries(recent, []);
    await expect(sessionEntriesIn(parts(page).backlog)).toHaveCount(1);
    await expect(recent.locator(".done-story")).toHaveCount(0);
    await expect(recent).not.toContainText(/could not be read|unreadable/);
  });

  await test.step("a done catalog read that fails: the column says done stories could not be read, with its count incomplete", async () => {
    const revision = await publishDoneFiles(
      page,
      afterGitHubStops,
      doneStories.published(now),
    );
    await failFirstDoneRead(
      page,
      (query) => query.get("revision") === revision && isDoneCatalog(query),
      "The published Done catalog could not be read.",
    );
    await page.reload();
    await expectMembership(page, {
      taken: [],
      backlog: [doneStories.queued.title],
    });
    await expect(recent).toContainText("Done stories could not be read.");
    await expect(recent).not.toContainText("catalog-done");
    expect(recordsAskedAt(page, revision)).toEqual([]);
    await expectEntries(recent, []);
    await expect(sessionEntriesIn(parts(page).backlog)).toHaveCount(1);
    await expect(recent.locator(".done-story")).toHaveCount(0);
    await expect(columnCountOf(recent)).toHaveText("Entry count incomplete");
  });

  await test.step("done records published without a catalog: the column names the gap and its repair, reads no record,", async () => {
    const revision = await publishDoneFiles(
      page,
      afterGitHubStops,
      doneStoryReadFailures.withoutCatalog(now),
    );
    await page.reload();
    await expectMembership(page, {
      taken: [],
      backlog: [doneStories.queued.title],
    });
    await expect(recent).toContainText(
      "Done stories could not be read. The done catalog does not describe the published done records: done catalog is not published beside the 3 done records. Run the product backlog's `catalog-done` to rebuild it from the done records, then publish the rebuilt catalog.",
    );
    await expectEntries(recent, []);
    await expect(columnCountOf(recent)).toHaveText("Entry count incomplete");
    expect(recordsAskedAt(page, revision)).toEqual([]);
  });

  await test.step("a done record published beside a catalog that does not list it: the column names the stale catalog and the same repair, reads no record,", async () => {
    const revision = await publishDoneFiles(
      page,
      afterGitHubStops,
      doneStoryReadFailures.staleCatalog(now),
    );
    await page.reload();
    await expectMembership(page, {
      taken: [],
      backlog: [doneStories.queued.title],
    });
    await expect(recent).toContainText(
      `Done stories could not be read. The done catalog does not describe the published done records: done catalog does not list done/${doneStories.lastWeek.file}. Run the product backlog's \`catalog-done\` to rebuild it from the done records, then publish the rebuilt catalog.`,
    );
    await expectEntries(recent, []);
    await expect(recent.locator(".done-story")).toHaveCount(0);
    expect(recordsAskedAt(page, revision)).toEqual([]);
  });

  await test.step("malformed done records beside readable ones: the column names each file with its problem, and still shows the readable cards", async () => {
    await publishDoneFiles(
      page,
      afterGitHubStops,
      doneStoryReadFailures.malformed.published(now),
    );
    await page.reload();
    await expectMembership(page, {
      taken: [],
      backlog: [doneStories.queued.title],
    });
    await expect(
      recent
        .getByRole("list", { name: "Unreadable done records" })
        .getByRole("listitem"),
    ).toHaveText([
      `Done record ${doneStoryReadFailures.malformed.futureFile} is unreadable: done record schemaVersion must be 1.`,
      `Done record ${doneStoryReadFailures.malformed.misnamedFile} is unreadable: done record names another identity.`,
    ]);
    await expectEntries(recent, [
      doneStories.executed.title,
      doneStories.removed.title,
    ]);
    await expect(recent).not.toContainText("Done stories could not be read.");
  });
});
