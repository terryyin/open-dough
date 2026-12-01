// A run on a merge's side parent alone cannot establish the base's verdict:
// the launch judges the first parents a fresh check of published Git
// verified, so the start asks instead of starting.

import { keptStarts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import {
  originCommit,
  publishLaterHead,
} from "../../dashboard/test-support/support/publishLaterHead.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { actionsForRuns } from "../../dashboard/test-support/support/baseCiActions.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";

const baseCiUnreadHeading = "Base CI could not be read";

test("a pass only on a merged side parent cannot start without asking", async ({
  page,
  dashboard,
  origin,
}) => {
  const { head, published } = await publishLaterHead(
    origin,
    page,
    "trunk before the merge",
  );
  const side = await originCommit(origin, "side branch work", [head]);
  const merge = await originCommit(origin, "merge side branch", [head, side]);
  await origin.originGit("update-ref", "refs/heads/main", merge);
  published.serveActions(
    actionsForRuns([
      makeMe.aCiRun
        .with({
          headSha: side,
          conclusion: "success",
          url: "https://ci.invalid/side-pass",
        })
        .please(),
    ]),
  );
  await openUntilRead(page);
  await pressStoryStart(
    parts(page).backlog.getByRole("article", { name: "Story A" }),
    "execution",
  );
  const dialog = page.getByRole("dialog", {
    name: "Start execution in Claude Code",
  });
  await dialog.getByRole("button", { name: "Start", exact: true }).click();
  await expect(
    dialog.getByRole("heading", { name: baseCiUnreadHeading }),
  ).toBeFocused();
  await expect(dialog).toContainText(
    "No result of the selected check was found in the readable history",
  );
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await keptStarts(dashboard)).toEqual([]);
  expect(await origin.takenProfiles()).toEqual([]);
});
