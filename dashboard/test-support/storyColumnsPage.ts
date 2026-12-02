// The story-columns journey (./launchJourney.ts) as the dashboard page shows it:
// the page opens on the queued revision of its committed origin, beside a
// Doughnut origin to switch to, and a journey launches from Backlog cards and
// shows each later revision by reloading the page, by the page being seen
// again, or in the open page once its own steady pace of page time passes.

import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { Page } from "@playwright/test";
import { expect, githubFor } from "./dashboardTest.ts";
import { publishCommittedOrigin } from "./committedOrigin.ts";
import { shortRevision, expectSettledPage, parts } from "./dashboardPage.ts";
import {
  doughnutBacklog,
  doughnutHistory,
  doughnutRecords,
  doughnutRepository,
} from "./doughnutProject.ts";
import type { StoryColumnsJourney } from "./launchJourney.ts";
import type { StoryWorkflow } from "./storyActionNames.ts";
import { storyStart } from "./storyCardControls.ts";
import { setPageVisibility } from "./autoRefreshJourney.ts";
import { publishMovingHistory } from "./publishedMovingOrigin.ts";
import { defaultRepository } from "./publishedOriginBasics.ts";
import {
  expectServedHomesReach,
  routeServedHomesToPublication,
} from "./support/fixtureOriginRoute.ts";
import { commitPublishedOrigin } from "./support/publishedOrigin.ts";
import {
  openUntilRead,
  untilPageRequestsAnswered,
  untilPublishedWorkRead,
} from "./pageRequestNotes.ts";

export type Workflow = "Execution" | "Refinement";

// The story workflow a journey's `Workflow` names.
export const storyWorkflow = (workflow: Workflow): StoryWorkflow =>
  workflow === "Execution" ? "execution" : "refinement";

export async function openStoryColumnsJourney(
  page: Page,
  columnsJourney: StoryColumnsJourney,
  sessionNavigation?: {
    home: string;
    afterGitHubStops: (cleanup: () => Promise<void>) => void;
  },
) {
  const github = githubFor(page);
  const origin = await publishCommittedOrigin(page, {
    repoDir: columnsJourney.origin,
    revision: columnsJourney.queued,
    repository: defaultRepository,
  });
  routeServedHomesToPublication(github, defaultRepository);
  expectServedHomesReach(github, defaultRepository, columnsJourney.queued);
  let doughnutRevision: string;
  if (sessionNavigation === undefined) {
    const doughnut = commitPublishedOrigin({
      branch: "main",
      backlog: doughnutBacklog,
      files: doughnutRecords,
    });
    await publishCommittedOrigin(page, {
      repoDir: doughnut.origin,
      revision: doughnut.revision,
      repository: doughnutRepository,
    });
    doughnutRevision = doughnut.revision;
  } else {
    // Existing sessions attach in their local folders. These journeys do
    // not start workflows from a catalog-installed checkout.
    await Promise.all(
      ["open-dough", "doughnut", "pygardon"].map((project) =>
        mkdir(path.join(sessionNavigation.home, "git", project), {
          recursive: true,
        }),
      ),
    );
    const doughnut = await publishMovingHistory(
      page,
      doughnutHistory,
      "published",
      sessionNavigation.afterGitHubStops,
      doughnutRepository,
    );
    doughnutRevision = doughnut.revisions.published;
  }
  routeServedHomesToPublication(github, doughnutRepository);
  expectServedHomesReach(github, doughnutRepository, doughnutRevision);
  await openUntilRead(page);
  const { backlog, readRevision } = parts(page);
  const card = (title: string) => backlog.getByRole("article", { name: title });
  const action = (title: string, workflow: Workflow) =>
    storyStart(card(title), storyWorkflow(workflow));
  const settled = () => expectSettledPage(page);
  return {
    card,
    action,
    settled,
    doughnutRevision,
    // Origin publishes the revision, and the page reads it: after a reload,
    // after being seen again (`reload: false`), or, given the `pace` that
    // lets the paused page clock pass its steady pace, in the open page by
    // its own revision check. That check's pace restarts when its previous
    // answer arrives, which can land while the clock runs, so it may fall due
    // just after the given pace ends; a second pace always reaches it. A new
    // revision can show before the cards it brings, so the page settles after
    // it.
    show: async (
      revision: string,
      {
        reload = true,
        pace,
      }:
        | { reload?: boolean; pace?: undefined }
        | { reload?: undefined; pace: () => Promise<void> } = {},
    ) => {
      origin.advanceTo(revision);
      expectServedHomesReach(github, defaultRepository, revision);
      if (pace !== undefined) {
        await pace();
        await untilPublishedWorkRead(page);
        const shown = await readRevision.textContent();
        if (!shown?.includes(shortRevision(revision))) await pace();
      } else if (reload) await page.reload();
      else {
        await setPageVisibility(page, "hidden");
        await setPageVisibility(page, "visible");
      }
      await untilPublishedWorkRead(page);
      await expect(readRevision).toContainText(shortRevision(revision));
      await settled();
    },
    // Launches the workflow from the story's card, confirming its dialog, and
    // waits for startup's answers before checking that it reconciled. The
    // fresh published-work read after settlement reads every card's
    // preparation again, temporarily taking their Start actions away, so a
    // later launch begins on settled cards. When base CI asks (unread/failed
    // fake), Continue with the named confirmation so journeys that are not
    // asserting that gate still start (SEED-210).
    launch: async (title: string, workflow: Workflow) => {
      // After a project switch the Backlog card can arrive after settlement
      // words; wait for the Start control itself rather than a short enable.
      await untilPageRequestsAnswered(page);
      const start = await action(title, workflow);
      await expect(start).toBeEnabled();
      await start.click();
      const dialog = page.getByRole("dialog", {
        name: `Start ${workflow} in Claude Code`,
      });
      await dialog.getByRole("button", { name: "Start" }).click();
      const continueName = {
        name: /Continue (on failing base|while CI runs|without CI result)/,
      };
      const continueBaseCi = dialog.getByRole("button", continueName);
      // The dialog counts only while it offers no Continue, so one wait ends
      // when it closes or when it asks to continue without base CI, and no
      // second wait is left polling after the other answers.
      await dialog
        .filter({ hasNot: page.getByRole("button", continueName) })
        .waitFor({ state: "hidden" });
      if ((await continueBaseCi.count()) > 0) {
        await continueBaseCi.click();
      }
      await untilPageRequestsAnswered(page);
      await expect(page.getByText(/this story's actions/)).toHaveCount(0);
    },
  };
}
