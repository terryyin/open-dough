import { sourceRevision } from "../../dashboard/test-support/intentCodeBrowsePage.ts";
import { purposeRegion } from "../../dashboard/test-support/intentPerspectivePage.ts";
import {
  completedChanges,
  selectCompletedStoryInIntent,
} from "../../dashboard/test-support/support/intentCompletedStory.ts";
import {
  intentLocationsRepository,
  intentTrunkCompletionOntoTip,
} from "../../dashboard/test-support/support/intentCompletedHistory.ts";
import { intentStory } from "../../dashboard/test-support/support/intentStoryPage.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";

const guide = "docs/notes.md";

const originRepository = intentTrunkCompletionOntoTip(
  { completedTests: true, advance: true },
  intentLocationsRepository().withRevision("without Intent locations", {
    remove: [".planning/open-dough.json"],
  }),
).please();

test.use({ originRepository });

test("a published story without Intent locations can browse unchanged source and its changed diff", async ({
  page,
  origin,
}) => {
  const completion =
    await test.step("Given Story A completed without Intent locations", () =>
      origin.revision("completion"));
  const { intent, story } =
    await test.step("When I open the completed story in Intent", async () => {
      const { intent } = await selectCompletedStoryInIntent(
        page,
        origin,
        origin.revision("advance after completion"),
      );
      return { intent, story: intentStory(intent) };
    });
  await test.step("When I browse the story's files", () => story.browseFiles());
  await test.step("Then the inventory says no Intent locations are configured", () =>
    expect(story.files).toContainText("No Intent locations are configured"));
  await test.step("When I open the unchanged guide from the repository listing", async () => {
    await story.listRevision();
    await story.expandFolderPath("docs");
    await story.file(guide).click();
  });
  await test.step("Then its Purpose reads the guide's source at the completion", async () => {
    await expect(purposeRegion(intent)).toContainText("notes 11");
    await expect(sourceRevision(intent, guide)).toContainText(
      completion.slice(0, 7),
    );
  });
  await test.step("And the changed test file's diff shows the completed change", async () => {
    await story.expandFolderPath("dashboard/tests");
    expect(await story.diff(completedChanges.modified)).toContain("completed");
  });
});
