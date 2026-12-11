import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import {
  pressStoryStart,
  storyStart,
} from "../../dashboard/test-support/storyCardControls.ts";

test("Start execution explains that Cursor sign-in failed during model verification", async ({
  page,
  origin,
  cursor,
}) => {
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  const card = parts(page).backlog.getByRole("article", {
    name: "Story A",
    exact: true,
  });
  const launch = await (
    await pressStoryStart(card, "execution")
  ).chooseHost("cursor");
  await launch.chooseModel("gpt-5.2");
  cursor.listModels(
    undefined,
    "Error: Authentication required. Run 'agent login'.\nPrivate diagnostic from Cursor.\n",
  );
  await launch.start();

  await expect(card).toContainText(
    "Launch failed: Grok Build model choices could not be verified. Grok Build CLI requires sign-in. Run cursor-agent login, then retry. Nothing was launched.",
  );
  await expect(card).not.toContainText("Private diagnostic from Cursor.");
  await expect(await storyStart(card, "execution")).toBeEnabled();
  expect(cursor.modelReads()).toHaveLength(2);
  expect(cursor.calls()).toEqual([]);
  expect(await origin.takenProfiles()).toEqual([]);
});
