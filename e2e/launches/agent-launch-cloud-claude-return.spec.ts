// Coming back to a refinement hosted on claude.ai after the Dashboard was off
// while it announced, prepared and landed the story. Where else its link
// appears is in
// ../../dashboard/frontend-tests/launches/selected-hosted-session.spec.ts.
import { agentIdentity } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import {
  queuedReadyPlanning,
  queuedRepositoryWithRoughStory,
  roughStoryC,
} from "../../Distribution/tests/support/queued-repository.mjs";
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import {
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import { planHref } from "../../dashboard/test-support/queuedPlanNavigation.ts";
import { restart } from "../../dashboard/test-support/responsiveRecovery.ts";
import {
  openSessionsSidebar,
  sessionsSidebarParts,
} from "../../dashboard/test-support/sessionsSidebarPage.ts";
import {
  inspectedDetail,
  pressStoryStart,
  selectedCard,
  selectedStoryLink,
  slicePlanLink,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import { expectBadges } from "../../dashboard/test-support/storyCardFacts.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import { hostedSessionUrl } from "../../dashboard/test-support/support/claudeCloudClient.ts";
import { keptLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import { terminalPanel } from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  claudeCloudSubmissions,
  expect,
  test as base,
  trustSubmissionFolder,
} from "./cloudClaude.ts";
import { completedStart } from "./cloudCodex.ts";
import { hostedAgent } from "./cloudHostedStart.ts";
import { mainOf } from "./cloudHostedDelivery.ts";
import { landHostedPreparation } from "./cloudHostedPreparation.ts";
import {
  followToHostedSession,
  openOnWebName,
  serveClaudeSite,
} from "./hostedSessionPage.ts";

// Starts the Dashboard again on the closed one's machine and address.
const test = base.extend<{ startAgain: () => Promise<void> }>({
  startAgain: async ({ dashboard, origin, github }, use) => {
    const started: DashboardServer[] = [];
    await use(async () => {
      started.push(await restart(dashboard, origin, github));
    });
    for (const server of started) await server.close();
  },
});

test.use({
  originRepository: queuedRepositoryWithRoughStory(roughStoryC).please(),
});

test("Return to the same claude.ai session and its landed plan after the Dashboard was off throughout", async ({
  dashboard,
  page,
  origin,
  startAgain,
}) => {
  const card = storyCard(parts(page).backlog, roughStoryC.title);
  const pin = origin.revision("queued");
  const asked = await serveClaudeSite(page);
  const push =
    await test.step("Given Story C is queued and nothing can be published yet", () => {
      trustSubmissionFolder(dashboard.home);
      return origin.holdPushes();
    });
  await test.step("When I start its refinement in Claude Code cloud", async () => {
    const dialog = await (
      await pressStoryStart(card, "refinement")
    ).chooseCloud("claude");
    const accepted = nextAcceptedAttempt(page);
    await dialog.start();
    expect(await settledOutcome(dashboard, (await accepted).id)).toMatchObject({
      kind: "launched",
    });
  });
  await test.step("Then the session is on its card and nothing opened by itself", async () => {
    await expect(storyCardSessions(card)).toContainText("Hosted session");
    expect(page.context().pages()).toHaveLength(1);
    expect(asked).toEqual([]);
  });
  const saved =
    await test.step("When I stop the Dashboard before anything is published", async () => {
      await page.goto("about:blank");
      await dashboard.close();
      expect(await mainOf(origin)).toBe(pin);
      return keptLaunchRecords(dashboard);
    });
  const announced =
    await test.step("And the hosted session announces the preparation", async () => {
      push.release();
      await expect.poll(() => completedStart(dashboard.home)).toBeDefined();
      expect(completedStart(dashboard.home)).toMatchObject({
        ok: true,
        requestedRevision: pin,
        observedRevision: pin,
      });
      return mainOf(origin);
    });
  const agent = await test.step("And one agent holds it", () =>
    hostedAgent(origin));
  const { release, landing, landed } =
    await test.step("And that agent releases it with the prepared story", () => {
      const { files, storyStates } = queuedReadyPlanning([roughStoryC]);
      return landHostedPreparation(
        dashboard.home,
        roughStoryC.identity,
        announced,
        { message: "Prepare Story C", files, storyStates },
      );
    });
  await test.step("Then the release was staged and the landing accepted", () => {
    expect(release).toMatchObject({
      ok: true,
      result: { status: "release-staged" },
    });
    expect(landing).toMatchObject({ ok: true, result: { ok: true } });
  });
  await test.step("And main went from the pin to the announcement to one landing", async () => {
    const history = await origin.originGit("rev-list", `${pin}..main`);
    expect(history.trim().split("\n")).toEqual([landed, announced]);
    const changed = await origin.originGit(
      "show",
      "--format=",
      "--name-status",
      landed,
    );
    expect(changed).toContain(`D\t.planning/${agentIdentity(agent).path}`);
    expect(changed).toContain("A\t.planning/slice-plans/C/PLAN.md");
  });
  await test.step("When I start the Dashboard again and return", async () => {
    await startAgain();
    await page.goto("/");
  });
  await test.step("Then Story C is planned and ready with Preparing cleared", async () => {
    await expectBadges(card, {
      shown: ["Slice planned", "Ready for execution"],
    });
    await expect(credit(card).preparing).toHaveCount(0);
    await expect(slicePlanLink(await inspectedDetail(card))).toHaveAttribute(
      "href",
      planHref("terryyin/open-dough", landed, "slice-plans/C/PLAN.md"),
    );
  });
  await test.step("And its session still reads as hosted, with only its record to delete here", async () => {
    const session = storyCardSessions(card);
    await expect(session).toContainText("Hosted session");
    await session.getByRole("button", { name: "More session actions" }).click();
    await expect(session.getByRole("button")).toHaveText([
      "",
      "Delete record…",
    ]);
    await expect(page.getByRole("button", { name: /terminal/i })).toHaveCount(
      0,
    );
  });
  await test.step("When I open it from the story's actions, then the same session opens in a new tab", () =>
    followToHostedSession(selectedStoryLink(page, openOnWebName)));
  await test.step("And when I open it from the Sessions sidebar after a reload, it opens there too", async () => {
    await page.reload();
    await openSessionsSidebar(page);
    await followToHostedSession(
      sessionsSidebarParts(page)
        .row(roughStoryC.title)
        .getByRole("link", { name: openOnWebName, exact: true }),
    );
    expect(asked).toEqual([hostedSessionUrl, hostedSessionUrl]);
  });
  await test.step("And its sidebar row goes to the story alone", async () => {
    await sessionsSidebarParts(page).entry(roughStoryC.title).click();
    await expect(card).toHaveClass(selectedCard);
  });
  await test.step("And no Side panel opened, the record is unchanged and one session was submitted in total", async () => {
    await expect(terminalPanel(page)).toHaveCount(0);
    expect(keptLaunchRecords(dashboard)).toEqual(saved);
    expect(claudeCloudSubmissions(dashboard.home)).toHaveLength(1);
    expect(await mainOf(origin)).toBe(landed);
  });
});
