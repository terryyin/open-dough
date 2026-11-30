// A page outliving its dashboard process: one preview-mode page is reloaded
// across a restart on the same machine and shows
// the same cards and retrieval time advances. The new process reuses
// the first process’s retained seed and enrichment at the verified pin.

import { readFileSync, statSync } from "node:fs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  expectSettledPage,
  parts,
  shortRevision,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  sharedDashboardBuild,
  startDashboardServer,
} from "../../dashboard/test-support/support/dashboardServer.ts";
import { boardPathsAt } from "../../dashboard/test-support/boardRecordReadNotes.ts";
import { collectAuthenticatedReads } from "../../dashboard/test-support/support/historicalCreditReads.ts";
import { untilPageReadsAnswered } from "../../dashboard/test-support/pageRequestNotes.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { publishes } from "../../dashboard/test-support/support/fakeGitHub.ts";
import { expectServedHomesReach } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import {
  entryFile,
  expect,
  test,
} from "../../dashboard/test-support/retainedAnswersJourney.ts";

test.describe("a page outliving its dashboard process (preview launch mode)", () => {
  test("a reload after a restart on the same machine shows the same cards, retrieved anew, reusing the retained record at the verified pin", async ({
    page,
    dashboard,
    github,
    machine,
  }) => {
    const { files, seed: seedPath } = makeMe.aProjectRevision
      .labeled("page")
      .please();
    const publication = publishes({ files });
    const { revision } = publication;
    github.serve(defaultRepository, publication);
    expectServedHomesReach(github, defaultRepository, revision);
    const reads = collectAuthenticatedReads(page);
    await page.goto("/");
    await expectSettledPage(page);
    await untilPageReadsAnswered(page);
    const { board, readRevision, retrievedAt } = parts(page);
    await expect(readRevision).toContainText(shortRevision(revision));
    // What the cards say, however the browser lays it out.
    const said = async () =>
      ((await board.textContent()) ?? "").replace(/\s+/g, " ");
    const cards = await said();
    expect(cards).toContain("Fixture Committer");
    expect(
      github.calls.filter(
        ({ request }) => request.kind === "commit" && request.sha === revision,
      ),
    ).toHaveLength(1);
    const firstRetrievedAt = await retrievedAt.getAttribute("datetime");
    expect(boardPathsAt(reads, revision)).toContain(seedPath);
    const seed = files[seedPath];
    if (seed === undefined) throw new Error("Missing published seed.");
    const retainedSeed = entryFile(
      machine,
      revision,
      `${seedPath}\0local-record`,
    );
    expect(JSON.parse(readFileSync(retainedSeed, "utf8"))).toMatchObject({
      text: seed,
    });
    const keptInode = statSync(retainedSeed).ino;

    const before = github.calls.length;
    const beforeReload = reads.length;
    await dashboard.close();
    const restarted = await startDashboardServer({
      mode: "preview",
      prebuilt: sharedDashboardBuild,
      github,
      machine,
      port: Number(new URL(dashboard.baseURL).port),
    });
    try {
      expectServedHomesReach(restarted.github, defaultRepository, revision);
      await page.reload();
      await expectSettledPage(page);
      await untilPageReadsAnswered(page);
      await expect(readRevision).toContainText(shortRevision(revision));
      expect(await said()).toBe(cards);
      expect(boardPathsAt(reads.slice(beforeReload), revision)).toContain(
        seedPath,
      );
      expect(statSync(retainedSeed).ino).toBe(keptInode);
      await expect(retrievedAt).not.toHaveAttribute(
        "datetime",
        firstRetrievedAt ?? "",
      );
      expect(
        github.calls
          .slice(before)
          .filter(
            ({ request }) =>
              request.kind !== "matching-refs" && request.kind !== "ref",
          )
          .map(({ request }) => request),
      ).toEqual([]);
    } finally {
      await restarted.close();
    }
  });
});
