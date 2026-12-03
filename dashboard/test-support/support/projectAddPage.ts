import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { addedRepository, addedLocalPath } from "./projectAddMachine.ts";
import { overviewResponseFacts } from "./overviewAnswerFacts.ts";
import {
  addProjectButton,
  addProjectDialog,
  back,
  settings,
  settingsHeading,
} from "./systemSettingsPage.ts";
import { expectProjectChoice } from "../projectChoice.ts";

// Adds the sample project through the dialog, which selects it, and waits
// until the sessions read asked after the addition answered with it.
export async function addProjectOnPage(page: Page) {
  const offered = page.waitForResponse(
    async (response) => {
      if (
        !response.url().endsWith("/__agent-launch") ||
        response.status() !== 200
      )
        return false;
      // A read the page navigated away from before its body arrived, or one
      // answering that the page's held sessions are unchanged, names none.
      const { definitions } = await overviewResponseFacts(response);
      return (definitions ?? []).some(
        (definition) => definition.source === "sample-app",
      );
    },
    { timeout: 5_000 },
  );
  await addProjectThroughDialog(page);
  await offered;
}

// The dialog's steps alone: the sample project is added and selected, whatever
// the page's reads of the machine's sessions then do.
export async function addProjectThroughDialog(page: Page) {
  if (!(await settingsHeading(page).isVisible())) await settings(page).click();
  await addProjectButton(page).click();
  const dialog = addProjectDialog(page);
  const url = dialog.getByRole("textbox", { name: "GitHub URL" });
  const local = dialog.getByRole("textbox", { name: "Execution checkout" });
  await expect(url).toBeFocused();
  await url.fill(`https://github.com/${addedRepository}.git`);
  await expect(local).toHaveValue("~/git/sample-app");
  await local.fill(addedLocalPath);
  await url.fill("https://github.com/Example/Sample-App");
  await expect(local).toHaveValue(addedLocalPath);
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toBeHidden();
  await back(page).click();
  await expectProjectChoice(page, "Sample App");
}
