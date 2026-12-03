// The open Codex card entry and closed Claude Done-history entry of the
// mixed-host story.
import type { Page } from "@playwright/test";
import { expect } from "./dashboardTest.ts";
import {
  parts,
  sessionEntryShowing,
  shownDoneSessionEntriesOf,
} from "./dashboardPage.ts";
import { openTerminalControl, terminalPanel } from "./terminalScreenPage.ts";
import { storyCard } from "./storyCardControls.ts";
import { sessionsSidebarParts } from "./sessionsSidebarPage.ts";

export async function openOnlySidebarSession(page: Page, state: string) {
  const sidebar = sessionsSidebarParts(page);
  await sidebar.button.click();
  await expect(sidebar.entries).toHaveCount(1);
  await expect(sidebar.entries.filter({ hasText: state })).toHaveCount(1);
  await sidebar.entries.getByRole("button").click();
  const panel = terminalPanel(page);
  await expect(panel).toHaveCount(1);
  return panel;
}

export async function expectMixedContinuation(
  page: Page,
  story: string,
  codexSession: string,
  notice?: string,
) {
  const card = storyCard(parts(page).board, story);
  const codex = sessionEntryShowing(card, codexSession);
  await expect(codex).toBeVisible();
  if (notice !== undefined)
    await expect(codex.getByText(notice, { exact: true })).toBeVisible();
  else await expect(codex.locator("p.quiet")).toHaveCount(0);
  await expect(
    parts(page)
      .recentlyDone.getByRole("article")
      .filter({ hasText: /Refinement[\s\S]*Codex/ }),
  ).toHaveCount(0);
  // A Claude session marked done to allow the Codex launch stays Done.
  const claude = await shownDoneSessionEntriesOf(
    page,
    story,
    /Refinement[\s\S]*Claude Code/,
  );
  await expect(openTerminalControl(claude)).toBeVisible();
}
