// File-header Follow up on a Done story's diff in Review changes or Intent
// Purpose (`../../src/StoryAnchoredFollowUp.tsx`): the control beside the file path, and
// the Start session dialog's follow-up context list.

import { expect, type Locator, type Page } from "@playwright/test";
import { LaunchDialog } from "./launchDialog.ts";

export const fileFollowUp = (scope: Locator, storyName: string) =>
  scope.getByRole("button", { name: `Follow up ${storyName}`, exact: true });

export const followUpContextList = (dialog: Locator) =>
  dialog.getByRole("list", { name: "Follow-up context" }).getByRole("listitem");

// The project launch dialog a Follow up opens.
export const fileFollowUpDialog = (page: Page, project = "Open Dough") =>
  new LaunchDialog(page, { project });

export function followUpComposer(launch: LaunchDialog) {
  const { dialog } = launch;
  const sessions = dialog.getByRole("group", { name: "Attach sessions" });
  return {
    async expectContext(
      storyName: string,
      context: readonly (string | RegExp)[],
    ) {
      await expect(dialog).toContainText(`Follows up ${storyName}`);
      await expect(followUpContextList(dialog)).toContainText([...context]);
    },
    async start(instruction?: string) {
      if (instruction !== undefined) await launch.fillDraft(instruction);
      await launch.start();
    },
    async cancel() {
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    },
    async expectSessionChoices(count: number) {
      await expect(sessions.getByRole("checkbox")).toHaveCount(count);
    },
    session(name: string | RegExp) {
      const row = sessions.locator(".follow-up-session").filter({
        has: dialog.page().getByRole("checkbox", { name, exact: true }),
      });
      const choice = row.getByRole("checkbox");
      return {
        async toggleSelectionByKeyboard() {
          await choice.press("Space");
        },
        async expectSelection(checked: boolean) {
          await expect(choice).toBeChecked({ checked });
        },
      };
    },
  };
}

// The existing Start session dialog after file Follow up: subject, file
// context lines, blank instruction, and the same Workspace / After checks
// defaults.
export async function expectFileFollowUpDialog(
  launch: LaunchDialog,
  storyName: string,
  context: readonly (string | RegExp)[],
) {
  await launch.expectShown();
  await followUpComposer(launch).expectContext(storyName, context);
  await expect(launch.draft).toHaveValue("");
  for (const [group, name] of [
    ["Workspace", "Execution checkout"],
    ["After checks", "Wait for review"],
  ] as const)
    await expect(launch.radio(group, name)).toBeChecked();
}
