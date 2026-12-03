// Story-card launches whose Board follows the same bare origin the installed
// workflow writes. The card locator survives published moves between columns.
import { expect, type Page } from "@playwright/test";
import {
  expectSettledPage,
  parts,
  storyCardSessions,
} from "./dashboardPage.ts";
import { backlogLaunchers, instructionField } from "./launchStoryCardPage.ts";
import {
  openUntilRead,
  reloadUntilRead,
  untilPageReadsAnswered,
  untilPageRequestsAnswered,
} from "./pageRequestNotes.ts";
import { nextAcceptedAttemptId } from "./acceptedAttemptPage.ts";
import { settledOutcome } from "./acceptedAttempts.ts";
import type { DashboardServer } from "./support/dashboardServer.ts";
import { publishCommittedOrigin } from "./committedOrigin.ts";
import { githubFor } from "./dashboardTest.ts";
import { tapWhereShown } from "./pageLayout.ts";
import { defaultRepository } from "./publishedOriginBasics.ts";
import { storyCard, storyStart } from "./storyCardControls.ts";
import { storyWorkflow, type Workflow } from "./storyColumnsPage.ts";
import {
  expectServedHomesReach,
  servedHomes,
} from "./support/fixtureOriginRoute.ts";
import { holdLaterTrunkTransfers } from "./laterTrunkTransfers.ts";
import { radio } from "./support/launchDialog.ts";
import { originMain, type BoardOrigin } from "./support/originBacklog.ts";

// Opens the Board of an installed project whose trunk follows `origin`'s
// main, once every served home reached it and the page read published work.
export async function openInstalledStoryBoard(
  page: Page,
  origin: BoardOrigin,
  // `keepsOpenedTrunk`: every later Board read, REST and Git, keeps the
  // opened trunk while starts publish, until `showPublished`.
  { keepsOpenedTrunk = false }: { keepsOpenedTrunk?: boolean } = {},
) {
  const initialRevision = await originMain(origin);
  const published = await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: initialRevision,
    repository: defaultRepository,
    follows: !keepsOpenedTrunk,
  });
  const github = githubFor(page);
  expectServedHomesReach(github, defaultRepository, initialRevision);
  await openUntilRead(page);
  const pinned = !keepsOpenedTrunk
    ? []
    : servedHomes(github).map((home) =>
        holdLaterTrunkTransfers(home, defaultRepository),
      );
  for (const home of pinned) home.releaseAt(initialRevision);
  return {
    ...installedStoryBoard(page),
    async showPublished() {
      // A trunk check the page still awaits began before the move; the
      // reloaded page's read would join it and keep the earlier revision.
      await untilPageReadsAnswered(page);
      const revision = await originMain(origin);
      for (const home of pinned) home.release();
      published.advanceTo(revision);
      expectServedHomesReach(github, defaultRepository, revision);
      await reloadUntilRead(page);
    },
  };
}

export function installedStoryBoard(page: Page) {
  const card = (title: string) => storyCard(parts(page).board, title);
  const action = (title: string, workflow: Workflow) =>
    storyStart(card(title), storyWorkflow(workflow));
  const { dialog, refinementDialog } = backlogLaunchers(page);
  // `title`'s `workflow` start settled: its startup announced it reconciled
  // and the card lists its one session, whose actions are no longer held.
  async function started(title: string, workflow: Workflow) {
    await expect(
      page.getByRole("log", { name: "Startup announcements" }),
    ).toContainText(
      `${title}: ${workflow.toLowerCase()} start reconciled with published story state.`,
    );
    await expect(storyCardSessions(card(title))).toHaveCount(1);
  }
  async function open(
    title: string,
    workflow: Workflow,
    using: "mouse" | "touch" = "mouse",
  ) {
    const control = await action(title, workflow);
    await expect(control).toBeEnabled();
    if (using === "touch") {
      await control.scrollIntoViewIfNeeded();
      await tapWhereShown(control);
    } else await control.click();
    const opened = workflow === "Execution" ? dialog : refinementDialog;
    const start = opened.getByRole("button", { name: "Start", exact: true });
    return {
      dialog: opened,
      instruction: instructionField(opened),
      chooseOneShot: () => radio(opened, "Tracking", "One-shot").check(),
      submit: () => (using === "touch" ? tapWhereShown(start) : start.click()),
    };
  }
  return {
    card,
    action,
    launchProblem: (title: string) => card(title).locator(".launch-problem"),
    settled: () => expectSettledPage(page),
    open,
    // Starts `title`'s `workflow` one-shot and waits until it settled.
    async startOneShot(title: string, workflow: Workflow) {
      const launch = await open(title, workflow);
      await launch.chooseOneShot();
      await launch.submit();
      await started(title, workflow);
    },
    // Starts `title`'s `workflow`, follows its accepted attempt until the
    // `server` running it settles it, and waits until the card lists its one
    // session.
    async startSettled(
      title: string,
      workflow: Workflow,
      server: DashboardServer,
    ) {
      const launch = await open(title, workflow);
      const acceptance = nextAcceptedAttemptId(page);
      await launch.submit();
      await settledOutcome(server, await acceptance);
      await untilPageRequestsAnswered(page);
      await expect(storyCardSessions(card(title))).toHaveCount(1);
    },
  };
}
