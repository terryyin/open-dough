import { agentIdentity } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  queuedReadyPlanning,
  queuedRepositoryWithRoughStory,
  roughStoryC,
} from "../../Distribution/tests/support/queued-repository.mjs";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import {
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import { planHref } from "../../dashboard/test-support/queuedPlanNavigation.ts";
import {
  inspectedDetail,
  pressStoryStart,
  slicePlanLink,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import { expectBadges } from "../../dashboard/test-support/storyCardFacts.ts";
import { codexAttaches } from "../../dashboard/test-support/support/codexTerminal.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { terminalScreen } from "../../dashboard/test-support/terminalScreen.ts";
import { openTerminalFromEntry } from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  cloudSubmissions,
  prepareCloudProject,
  thread,
  unloadCloudThread,
} from "./cloudCodex.ts";

test.use({
  preparationHost: "codex",
  originRepository: queuedRepositoryWithRoughStory(roughStoryC).please(),
});

test("Return to a refined Backlog story and its cloud conversation after missing the landing", async ({
  dashboard,
  page,
  origin,
  codexProtocol,
}) => {
  const { native, published } =
    await test.step("Given Story C is queued without a plan", () =>
      prepareCloudProject({ codexProtocol, page, origin }));
  const card =
    await test.step("When I start cloud refinement for Story C", async () => {
      const card = storyCard(parts(page).backlog, roughStoryC.title);
      await (
        await (await pressStoryStart(card, "refinement")).chooseCloud()
      ).start();
      return card;
    });
  await test.step("Then the story retains its hosted session", async () => {
    await expect(storyCardSessions(card)).toContainText("Codex Cloud");
  });
  const assignment =
    await test.step("When origin announces the preparation", async () => {
      const profile = makeMe.anAgentProfile
        .preparing({
          name: "Yui",
          identity: roughStoryC.identity,
          host: "codex",
        })
        .please();
      await origin.publishRevision({ agentProfiles: [profile] });
      return profile;
    });
  await test.step("And I reload before the preparation lands", async () => {
    await page.reload();
  });
  await test.step("Then Story C is still Preparing without a plan or assessment", async () => {
    await expect(credit(card).activity).toHaveText("Preparing");
    await expectBadges(card, {
      shown: ["Not recorded"],
      absent: ["Slice planned", "Ready for execution"],
    });
  });
  await test.step("When I leave the Board", async () => {
    await page.goto("about:blank");
  });
  const landing =
    await test.step("And origin publishes the refinement and releases the assignment", () => {
      const { files, storyStates } = queuedReadyPlanning([roughStoryC]);
      return origin.publishRevision({
        files,
        storyStates,
        remove: [`.planning/${agentIdentity(assignment.name).path}`],
      });
    });
  await test.step("And I return with the thread unavailable locally", async () => {
    unloadCloudThread(native);
    await page.goto("/");
  });
  await test.step("Then Story C is planned and ready in Backlog with Preparing cleared", async () => {
    await expectBadges(card, {
      shown: ["Slice planned", "Ready for execution"],
    });
    await expect(credit(card).preparing).toHaveCount(0);
  });
  const detail = await test.step("When I inspect Story C", () =>
    inspectedDetail(card));
  await test.step("Then the detail shows the new refinement and assessment", async () => {
    await expect(detail).toContainText("Refinement: Refined");
    await expect(detail).toContainText("Assessment: Ready");
  });
  await test.step("And the plan link points to the landing", async () => {
    await expect(slicePlanLink(detail)).toHaveAttribute(
      "href",
      planHref(published.repository, landing, "slice-plans/C/PLAN.md"),
    );
  });
  await test.step("When I open the terminal from Story C", async () => {
    await openTerminalFromEntry(storyCardSessions(card));
  });
  await test.step("Then the original history opens", async () => {
    await terminalScreen(page).expectText("original retained history");
  });
  await test.step("And Codex resumes the same cloud thread without resubmitting", () => {
    expect(codexAttaches(native).map(({ args }) => args)).toEqual([
      ["resume", "--cloud", "--no-alt-screen", thread],
    ]);
    expect(cloudSubmissions(dashboard.home)).toHaveLength(1);
  });
});
