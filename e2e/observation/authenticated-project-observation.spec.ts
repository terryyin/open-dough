// The complete production read path for every catalog project: a real
// browser page, served by the fixture's built-preview server (the dev server
// mounts the same boundaries: ../../dashboard/backend-tests/runtime/serving-modes.spec.ts), requesting
// the local authenticated read boundary (`../../dashboard/server/authenticatedRead.ts`),
// which reads the catalog's real Git origins. Opening, selecting, and
// reloading a project resolves its configured ref, reads the backlog and
// reachable records at its pin, and renders them through the local boundary.

import { readFileSync } from "node:fs";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { fixtureCommitter } from "../../dashboard/test-support/support/publishedOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  shortRevision,
  expectMembership,
  expectProjectChoice,
  expectSettledPage,
  openDirection,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { restMembershipAsked } from "../../dashboard/test-support/originObservation.ts";
import { refuseOriginThroughServedHomes } from "../../dashboard/test-support/support/fixtureOriginRefusal.ts";
import {
  catalogExpectations,
  expectPinnedBoardReads,
} from "../../dashboard/test-support/catalogProjectExpectations.ts";
import { collectAuthenticatedReads } from "../../dashboard/test-support/support/historicalCreditReads.ts";
import { catalogPublications } from "../../dashboard/test-support/catalogProjectRecords.ts";
import {
  assertNoCredentialMarker,
  collectFiles,
} from "../../dashboard/test-support/support/credentialAbsence.ts";
import { expectServedHomesReach } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { projectTab } from "../../dashboard/test-support/projectChoice.ts";
import {
  canonicalRecord,
  inspectedDetail,
} from "../../dashboard/test-support/storyCardControls.ts";

// Shaped like a real GitHub token and placed only in the spawned server
// process's own environment, where the production `gh` invocation would see
// it, so a regression forwarding environment, stderr, or process state into
// a browser-visible surface would be caught here.
const credentialMarker = "gho_should-never-reach-a-browser-4c3b2a1f0e9d";

test.use({ extraEnv: { GH_TOKEN: credentialMarker } });

test("authenticated project observation: each catalog project opens and reloads through the local boundary; a refused credential reports a read failure that a reload after restored access recovers", async ({
  afterGitHubStops,
  page,
  github,
  dashboard: server,
}) => {
  const browserRequests: string[] = [];
  const reads = collectAuthenticatedReads(page);
  const responseBodies: string[] = [];
  page.on("request", (request) => {
    browserRequests.push(
      `${request.url()} ${JSON.stringify(request.headers())} ${request.postData() ?? ""}`,
    );
  });
  page.on("response", (response) => {
    void response
      .text()
      .then((text) => {
        responseBodies.push(text);
      })
      .catch(() => {
        // A non-text body carries no text a credential marker could hide in.
      });
  });
  const observed = new Map(
    await Promise.all(
      Object.values(catalogPublications).map(
        async (published) =>
          [
            published.repository,
            await publishCommittedFileHistory(
              page,
              makeMe.aRepository
                .withTrunkBranch(published.ref)
                .withCheckoutIdentity(fixtureCommitter)
                .withRevision("published", {
                  backlog: null,
                  files: published.files,
                })
                .please(),
              {
                repository: published.repository,
                trunk: "published",
                afterGitHubStops,
              },
            ),
          ] as const,
      ),
    ),
  );
  await page.goto(server.baseURL);
  const { direction, problem, readRevision } = parts(page);

  const pinned = Object.values(catalogExpectations).map((expectation) => ({
    ...expectation,
    revision: observed.get(expectation.repository)?.revisions.published ?? "",
  }));
  for (const expected of pinned) {
    const calls = observed.get(expected.repository)?.requests ?? [];
    await test.step(`${expected.label} renders its own backlog and detail from its verified Git trunk`, async () => {
      await projectTab(page, expected.label).check();
      await expectMembership(page, {
        taken: [expected.taken],
        backlog: [expected.queued],
      });
      await openDirection(page);
      await expect(direction).toContainText(expected.direction);
      await expectProjectChoice(page, expected.label);
      await expect(readRevision).toContainText(
        shortRevision(expected.revision),
      );
      for (const other of pinned.filter((p) => p !== expected)) {
        await expect(page.locator("body")).not.toContainText(other.taken);
        await expect(readRevision).not.toContainText(
          shortRevision(other.revision),
        );
      }

      const takenStoryCard = page.getByRole("article", {
        name: expected.taken,
      });
      const queuedCard = page.getByRole("article", {
        name: expected.queued,
      });
      await expectSettledPage(page);
      await expect(
        takenStoryCard.getByText("Not recorded", { exact: true }),
      ).toBeVisible();
      // Each story's source links are read in its detail.
      await expect(
        canonicalRecord(await inspectedDetail(takenStoryCard)),
      ).toHaveAttribute(
        "href",
        `https://github.com/${expected.repository}/blob/${expected.revision}/${expected.takenPath}`,
      );
      const detail = await inspectedDetail(queuedCard);
      await expect(canonicalRecord(detail)).toHaveAttribute(
        "href",
        `https://github.com/${expected.repository}/blob/${expected.revision}/${expected.queuedPath}#queued`,
      );
      await expect(detail).toContainText(expected.purpose);
    });

    await test.step(`${expected.label}'s Board reads name its catalog project, verified revision, and reachable records`, () => {
      expectPinnedBoardReads(reads, expected);
      expect(restMembershipAsked(calls)).toEqual([]);
    });

    await test.step(`reloading ${expected.label} opens ${expected.ref} again at its verified Git trunk`, async () => {
      await reloadUntilRead(page);
      await expect(readRevision).toContainText(
        shortRevision(expected.revision),
      );
      expect(restMembershipAsked(calls)).toEqual([]);
    });
  }

  const doughnutRepository = catalogPublications.doughnut.repository;
  const originalDoughnutRevision =
    observed.get(doughnutRepository)?.revisions.published ?? "";
  let restoreAccess: (() => void) | undefined;

  await test.step("with its credential refused, the selected project reports its own actionable failure and no snapshot", async () => {
    restoreAccess = refuseOriginThroughServedHomes(
      github,
      doughnutRepository,
      401,
    );
    expectServedHomesReach(
      github,
      doughnutRepository,
      originalDoughnutRevision,
    );
    await projectTab(page, "Doughnut").check();
    await expect(problem).toContainText(
      "GitHub answered HTTP 401 to the local GitHub CLI while reading main of nerds-odd-e/doughnut. Check that `gh auth status` succeeds and that this login can read nerds-odd-e/doughnut, then reload the page.",
    );
    await expect(page.getByRole("article")).toHaveCount(0);
    await expect(problem).toContainText("Reload the page to read again.");
    await expect(page.getByRole("button", { name: "Retry" })).toHaveCount(0);
  });

  await test.step("after access is restored, reloading shows the selected project's published work", async () => {
    const { doughnut } = catalogExpectations;
    if (restoreAccess === undefined) {
      throw new Error("expected the Doughnut credential refusal to restore");
    }
    restoreAccess();
    expectServedHomesReach(
      github,
      doughnutRepository,
      originalDoughnutRevision,
    );
    await page.reload();
    await expectMembership(page, {
      taken: [doughnut.taken],
      backlog: [doughnut.queued],
    });
    await expect(readRevision).toContainText(
      shortRevision(originalDoughnutRevision),
    );
    await expect(problem).toHaveCount(0);
    expect(
      restMembershipAsked(observed.get(doughnutRepository)?.requests ?? []),
    ).toEqual([]);
  });

  await test.step("the browser only ever asked its own server; nothing credential-like reached it", async () => {
    const requestedUrls = browserRequests.map(
      (snapshot) => new URL(snapshot.split(" ")[0] ?? "").origin,
    );
    expect(new Set(requestedUrls)).toEqual(new Set([server.origin]));
    expect(browserRequests.join("\n")).not.toContain("api.github.com");
    const storage = await page.evaluate<{
      local: string;
      session: string;
    }>(
      "({ local: JSON.stringify(window.localStorage), session: JSON.stringify(window.sessionStorage) })",
    );
    assertNoCredentialMarker(credentialMarker, [
      ...browserRequests,
      ...responseBodies,
      storage.local,
      storage.session,
      await page.content(),
    ]);
  });

  await test.step("no credential-like marker was written into the built preview's static assets", () => {
    const outDir = server.outDir;
    if (!outDir) {
      throw new Error("preview-mode server did not report its outDir");
    }
    assertNoCredentialMarker(
      credentialMarker,
      collectFiles(outDir).map((file) => readFileSync(file).toString("utf8")),
    );
  });
});
