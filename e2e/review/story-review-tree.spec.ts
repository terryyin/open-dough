// A story's changed files sit under their folders, with kind and path cues.
// Folders collapse and expand without losing the reader's place, even across
// Refresh and returning to Intent.

import {
  diffHeading,
  diffLines,
} from "../../dashboard/test-support/support/reviewPanes.ts";
import { openIntentReviewChanges } from "../../dashboard/test-support/reviewChangesPage.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import {
  kindStyles,
  nameStyle,
} from "../../dashboard/test-support/support/changeKindStyle.ts";
import { nestedTreeRows } from "../../dashboard/test-support/support/reviewTreeRows.ts";
import { openBacklog } from "../../dashboard/test-support/support/originBacklog.ts";
import { nestedRepository } from "../../dashboard/test-support/support/storyReviewWorktree.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import { storyLaunchWithPublishedReview } from "../../dashboard/test-support/support/storyLaunchRecord.ts";

test.use({ originRepository: nestedRepository("added\nconst example = 1;\n") });

test("a story's changed files show under folders that collapse and expand", async ({
  page,
  dashboard,
  origin,
}) => {
  const record = storyLaunchWithPublishedReview(origin, {
    base: origin.revision("trunk files"),
    revision: origin.revision("nested changes"),
  });
  keepLaunchRecords(dashboard, [record]);
  const card = await openBacklog(page, origin);
  const review = await openIntentReviewChanges(page, card);
  const { files, diffs } = review;
  await files.showOnlyChanged();
  await files.expectChangedFileCount(6);

  await test.step("files sit under their expanded folders, each folder in a chain separately, the root file at the top level", async () => {
    await files.expectTreeRows(nestedTreeRows);
    for (const name of [
      "Deleted dashboard/server/c.ts",
      "Added dashboard/src/a.tsx",
      "Modified dashboard/src/b.ts",
      "Added docs/adrs/drafts/0009-tree.md",
      "Renamed old/a.ts → new/a.ts",
      "Modified README.md",
    ]) {
      const file = files.row(name);
      await expect(file).toBeVisible();
      await expect(file).toHaveAttribute("title", name);
    }
    for (const name of ["dashboard", "server", "src", "drafts", "new"]) {
      await expect(files.folder(name)).toHaveAttribute("aria-expanded", "true");
    }
  });

  await test.step("selecting the first changed row opens its diff", async () => {
    await files.choose("Deleted dashboard/server/c.ts");
    await files.expectSelected("Deleted dashboard/server/c.ts");
    await expect(files.tree.locator('button[aria-pressed="true"]')).toHaveCount(
      1,
    );
    const diff = diffs.toRead("Deleted dashboard/server/c.ts");
    await expect(diffHeading(diff, { level: 3 })).toHaveText(
      "Deleted dashboard/server/c.ts",
    );
    await expect(diffLines(diff).first()).toHaveText("-c 0");
  });

  await test.step("each file's kind shows only in the style of its name", async () => {
    const style = await kindStyles(files.tree);
    for (const [name, expected] of [
      ["Added dashboard/src/a.tsx", style.added],
      ["Added docs/adrs/drafts/0009-tree.md", style.added],
      ["Modified dashboard/src/b.ts", style.modified],
      ["Modified README.md", style.modified],
      ["Deleted dashboard/server/c.ts", style.deleted],
      ["Renamed old/a.ts → new/a.ts", style.renamed],
    ] as const) {
      expect(await nameStyle(files.row(name)), name).toEqual(expected);
    }
    // Each row carries its kind from the shared change-kind model.
    await expect(
      files.tree.getByRole("listitem").filter({
        has: page.getByRole("button", {
          name: "Modified README.md",
          exact: true,
        }),
      }),
    ).toHaveAttribute("data-kind", "modified");
    // The kinds' colours differ from each other and from plain text, so the
    // comparison above can tell them.
    expect(
      new Set(
        [style.plain, style.added, style.modified, style.deleted].map(
          ({ color }) => color,
        ),
      ).size,
    ).toBe(4);
  });

  await test.step("a keyboard-focused file says its kind and full path in words", async () => {
    // The browser's first file follows its folder in the tab order.
    await files.folderName("server").focus();
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAccessibleName(
      "Deleted dashboard/server/c.ts",
    );
    // Its row shows its name, with its line counts beside it.
    await expect(page.locator(":focus > code")).toHaveText("c.ts");
  });

  await test.step("selecting a nested file heads its diff with its kind and full path", async () => {
    await files.choose("Added dashboard/src/a.tsx", "keyboard");
    const diff = diffs.toRead("Added dashboard/src/a.tsx");
    await expect(diffHeading(diff, { level: 3 })).toHaveText(
      "Added dashboard/src/a.tsx",
    );
    await expect(diffLines(diff)).toHaveText(["+added", "+const example = 1;"]);
    await diffs.expectSyntaxToken("Added dashboard/src/a.tsx", "const");
    await files.choose("Renamed old/a.ts → new/a.ts", "keyboard");
    await expect(
      diffHeading(diffs.toRead("Renamed old/a.ts → new/a.ts"), {
        level: 3,
      }),
    ).toHaveText("Renamed old/a.ts → new/a.ts");
  });

  await test.step("a collapsed folder hides its rows and tells its count, and expanding restores them as they were", async () => {
    // A nested folder collapsed first stays collapsed inside its parent.
    // A collapsed folder is named by its name and count.
    await files.folder("server").click();
    await expect(files.folder("server")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await files.folder("dashboard").click();
    await expect(files.folder("dashboard")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await files.expectTreeRows([
      "dashboard 3 files",
      "docs",
      "  adrs",
      "    drafts",
      "      0009-tree.md",
      "new",
      "  a.ts",
      "README.md",
    ]);
    // The row shows the number; the words after it are read aloud only.
    const count = files
      .folderName("dashboard 3 files")
      .locator(".story-review-folder-count");
    await expect(count).toHaveText("3 files");
    await expect(count.locator(".visually-hidden")).toHaveText(" files");
    await expect(files.row("Added dashboard/src/a.tsx")).toBeHidden();
    await files.expectChangedFileCount(6);
    await expect(files.tree).toHaveAccessibleName("Repository files");

    await files.folder("dashboard").press("Enter");
    await expect(files.folder("dashboard")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await files.expectTreeRows([
      "dashboard",
      "  server 1 file",
      "  src",
      "    a.tsx",
      "    b.ts",
      "docs",
      "  adrs",
      "    drafts",
      "      0009-tree.md",
      "new",
      "  a.ts",
      "README.md",
    ]);
    await files.folder("server").press("Enter");
    await expect(files.folder("server")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await files.expectTreeRows(nestedTreeRows);
  });

  await test.step("collapsing the folder holding the selected file keeps its diff", async () => {
    await files.row("Modified dashboard/src/b.ts").click();
    const diff = diffs.toRead("Modified dashboard/src/b.ts");
    await expect(diff.getByText("+more", { exact: true })).toBeVisible();
    await files.folder("src").click();
    await expect(files.folder("src")).toHaveAttribute("aria-expanded", "false");
    await expect(files.row("Modified dashboard/src/b.ts")).toBeHidden();
    await expect(diffHeading(diff, { level: 3 })).toHaveText(
      "Modified dashboard/src/b.ts",
    );
    await expect(diff.getByText("+more", { exact: true })).toBeVisible();
    await files.folder("src").click();
    await expect(files.row("Modified dashboard/src/b.ts")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  await test.step("Refresh keeps the collapsed folder in the published pair", async () => {
    await files.folder("server").click();
    await review.refresh();
    await review.expectFeedback(/^Review refreshed:/);
    await files.expectTreeRows([
      "dashboard",
      "  server 1 file",
      "  src",
      "    a.tsx",
      "    b.ts",
      "docs",
      "  adrs",
      "    drafts",
      "      0009-tree.md",
      "new",
      "  a.ts",
      "README.md",
    ]);
    await expect(files.folder("server")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  await test.step("returning to Intent restores the kept expansion and diff", async () => {
    await review.backToBoard();
    const reopened = await openIntentReviewChanges(page, card);
    await expect(reopened.files.folder("server")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await reopened.files.expectSelected("Modified dashboard/src/b.ts");
    await reopened.diffs.expectShows("Modified dashboard/src/b.ts", "+more");
  });
});
