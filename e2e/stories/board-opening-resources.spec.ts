import type { Page } from "@playwright/test";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectSettledPage,
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  publishRosterOrigins,
  queuedStory,
  takenIdentity,
  takenStory,
} from "../../dashboard/test-support/agentRosterRecords.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import { composeSession } from "../../dashboard/test-support/agentTerminalBoundary.ts";
import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
import { showColumn } from "../../dashboard/test-support/boardPage.ts";
import { openCurrentTakenTerminal } from "../../dashboard/test-support/currentTakenTerminal.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import {
  closeTerminal,
  expectTerminalText,
  terminalPanel,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import { pressToolbarReviewChanges } from "../../dashboard/test-support/reviewChangesPage.ts";

test.use({
  projectFolders: ["open-dough"],
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});

// Match the production assets across build hashes. Positive checks after
// opening each view keep the early absence checks meaningful.
const terminalScript = /\/Terminal-.*\.js$/;
const reviewScript = /\/intent-perspective-.*\.js$/;
const takenWork = { identity: takenIdentity, title: takenStory };
const queuedPortrait = "/agent-avatars/atlas-2.webp";
const takenPortrait = "/agent-avatars/atlas-1.webp";

function observeRequests(page: Page) {
  const portraits = new Set<string>();
  const scripts: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/agent-avatars/")) portraits.add(path);
    if (path.endsWith(".js")) scripts.push(path);
  });
  return { portraits: () => [...portraits], scripts };
}

test("the phone Board requests portraits, enlargements, terminal and review only as they come into use", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  const { shortId } =
    await test.step("Given a Taken session beside a Preparing story", async () => {
      await publishRosterOrigins(page, afterGitHubStops);
      return composeSession(dashboard, "open-dough", takenWork);
    });
  const { portraits, scripts } =
    await test.step("When I open the Board on a phone", async () => {
      const requests = observeRequests(page);
      await openUntilRead(page);
      return requests;
    });
  const card =
    await test.step("Then the Board knows both assignments", async () => {
      await expectSettledPage(page, {
        backlog: [queuedStory],
        taken: [takenStory],
      });
      return storyCard(parts(page).taken, takenStory);
    });
  await test.step("And only the Preparing agent needs a portrait", async () => {
    await expect(
      credit(storyCard(parts(page).backlog, queuedStory)).agent,
    ).toHaveText("Kirara-chan");
    await expect(credit(card).agent).toHaveText("Akiho-chan");
    await expect.poll(portraits).toEqual([queuedPortrait]);
  });
  await test.step("And the optional scripts stay unloaded", () => {
    expect(scripts).not.toContainEqual(expect.stringMatching(terminalScript));
    expect(scripts).not.toContainEqual(expect.stringMatching(reviewScript));
  });

  await test.step("When I page to Taken", () => showColumn(page, "Taken"));
  await test.step("Then the Taken portrait arrives in view", async () => {
    await expect(credit(card).portrait).toBeInViewport();
    await expect.poll(portraits).toEqual([queuedPortrait, takenPortrait]);
  });
  await test.step("When I hover the portrait", () =>
    credit(card).hoverPortrait());
  await test.step("Then reduced motion adds only the enlarged still", async () => {
    await expect
      .poll(portraits)
      .toEqual([
        queuedPortrait,
        takenPortrait,
        "/agent-avatars/atlas-1-large.webp",
      ]);
  });

  await test.step("And the terminal is still unloaded", () => {
    expect(scripts).not.toContainEqual(expect.stringMatching(terminalScript));
  });
  await test.step("When I open the Taken terminal", () =>
    openCurrentTakenTerminal(storyCardSessions(card)));
  await test.step("Then the terminal loads and attaches", async () => {
    await expectTerminalText(terminalPanel(page), `attached ${shortId}`);
    expect(scripts).toContainEqual(expect.stringMatching(terminalScript));
  });
  await test.step("When I close the terminal", () =>
    closeTerminal(terminalPanel(page)));
  await test.step("Then review is still unloaded", () => {
    expect(scripts).not.toContainEqual(expect.stringMatching(reviewScript));
  });
  await test.step("When I review the story", () =>
    pressToolbarReviewChanges(page, card));
  await test.step("Then review loads in Intent", async () => {
    await expect(parts(page).intent).toBeVisible();
    expect(scripts).toContainEqual(expect.stringMatching(reviewScript));
  });
});

async function holdReplacedScript(page: Page, script: RegExp) {
  let release = () => {};
  const replaced = new Promise<void>((resolve) => {
    release = resolve;
  });
  // The browser can request the same script for preload and import.
  // The old build stays missing for both until the dashboard reloads.
  await page.route(script, async (route) => {
    await replaced;
    await route.fulfill({ status: 404 });
  });
  return {
    async expectLoading(message: string) {
      try {
        await expect(parts(page).loadingView(message)).toBeVisible();
      } finally {
        release();
      }
    },
    restore: () => page.unroute(script),
  };
}

test("a direct Intent visit can reload its destination when a deployment replaced the requested script", async ({
  page,
  afterGitHubStops,
}) => {
  const held =
    await test.step("Given a deployment replaces the requested Intent script", async () => {
      await publishRosterOrigins(page, afterGitHubStops);
      return holdReplacedScript(page, /\/IntentPerspective-.*\.js$/);
    });
  await test.step("When I visit Intent directly", () =>
    openUntilRead(page, "/?perspective=intent"));
  await test.step("Then I see progress until the script fails", () =>
    held.expectLoading("Loading Intent…"));
  await test.step("And the page reports that the view could not load", async () => {
    await expect(
      parts(page).problem.filter({ hasText: "This view could not load" }),
    ).toBeVisible();
  });
  await test.step("When I reload with the new script available", async () => {
    await held.restore();
    await parts(page).reloadView();
  });
  await test.step("Then my original Intent destination opens", () =>
    expect(parts(page).intent).toBeVisible());
});

test("a missing terminal script leaves the covering panel closable and the same card available", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  const held =
    await test.step("Given a Taken session whose terminal script has been replaced", async () => {
      await publishRosterOrigins(page, afterGitHubStops);
      await composeSession(dashboard, "open-dough", takenWork);
      return holdReplacedScript(page, terminalScript);
    });
  const card = await test.step("And I am viewing Taken", async () => {
    await openUntilRead(page);
    await showColumn(page, "Taken");
    return storyCard(parts(page).taken, takenStory);
  });
  await test.step("When I open the Taken terminal", () =>
    openCurrentTakenTerminal(storyCardSessions(card)));
  await test.step("Then I see progress until the script fails", () =>
    held.expectLoading("Loading terminal…"));
  const panel =
    await test.step("And the panel reports that the terminal could not load", async () => {
      const { openingTerminal } = parts(page);
      await expect(openingTerminal).toContainText("This view could not load");
      return openingTerminal;
    });
  await test.step("When I close the panel", () => closeSidePanel(panel));
  await test.step("Then I am back at the same Taken card", async () => {
    await expect(panel).toHaveCount(0);
    await expect(card).toBeInViewport();
  });
});
