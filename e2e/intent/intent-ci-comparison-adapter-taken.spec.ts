import { comparisonReading } from "../../dashboard/test-support/intentCiComparisonPage.ts";
import {
  fileReadingTab,
  proofRegion,
} from "../../dashboard/test-support/intentPerspectivePage.ts";
import { intentReviewFiles } from "../../dashboard/test-support/reviewChangesPage.ts";
import { browseStoryFiles } from "../../dashboard/test-support/intentModePage.ts";
// Taken adapter stories show a completed provisional ancestor while a
// newer attempt is running, without an Actions read or a branch-head API
// request for the comparison itself.
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { authenticatedReadEndpoint } from "../../dashboard/src/authenticatedReadRules.ts";
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import { notLandedYetExplanation } from "../../dashboard/src/storyCiComparison.ts";
import {
  adapterProject,
  passed,
} from "../../dashboard/test-support/intentCiAdapterProofProject.ts";
import { mainRun } from "../../dashboard/test-support/intentCiStoryRecords.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { rawRequest } from "../../dashboard/test-support/support/rawHttp.ts";
import { startWorkspacePath } from "../../dashboard/test-support/support/startOriginWorkspace.ts";
import { selectTakenStoryForCiComparison } from "../../dashboard/test-support/support/selectTakenStoryForCiComparison.ts";
import {
  serveTakenComparedBranch,
  serveTakenComparedTrunk,
  takenComparedBranchOrigin,
  takenComparedTrunkOrigin,
} from "../../dashboard/test-support/support/storyCiComparisonTakenFixture.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";

for (const mode of ["story-branch", "trunk"] as const) {
  const modeTest = test.extend({
    originRepository:
      mode === "trunk" ? takenComparedTrunkOrigin : takenComparedBranchOrigin,
  });
  modeTest(
    `a Taken adapter ${mode} story compares the completed ancestor of its running tip`,
    async ({ page, origin, dashboard, github }) => {
      const setup =
        mode === "trunk"
          ? await serveTakenComparedTrunk(page, origin)
          : await serveTakenComparedBranch(page, origin);
      const branch = "branch" in setup ? setup.branch : "main";
      const completed = "branchTip" in setup ? setup.branchTip : setup.trunkTip;
      const workspace =
        mode === "trunk"
          ? origin.project
          : startWorkspacePath(origin.project, branch);
      makeMe
        .theWorkspace(workspace)
        .writeAt("src/pending.ts", "published while CI is running\n")
        .commitAll("advance the live tip")
        .please();
      git(workspace, "push", "--quiet", "origin", `HEAD:refs/heads/${branch}`);
      const tip = git(workspace, "rev-parse", "HEAD");

      const ancestor = makeMe.aCiAdapterAttempt
        .passed({
          runId: "pipeline",
          attemptId: "complete",
          sha: completed,
          branch,
          url: mainRun,
          startedAt: "2026-11-05T10:00:00Z",
          completedAt: "2026-11-05T10:06:30Z",
        })
        .please();
      const running = makeMe.aCiAdapterAttempt
        .pending({
          runId: "pipeline",
          attemptId: "still-running",
          sha: tip,
          branch,
          url: mainRun,
          time: "2026-11-05T10:10:00Z",
        })
        .please();
      const baseline = passed("baseline", "before", setup.baseline, "main");
      const adapter = adapterProject(dashboard.home);
      const answer = (attempts: readonly unknown[]) => {
        adapter.answer({
          discover:
            branch === "main"
              ? { main: [baseline, ...attempts] }
              : { main: [baseline], [branch]: attempts },
          proof: { unavailable: "no proof kept" },
        });
      };
      // Call the comparison boundary alone, so unrelated board and CI status
      // requests cannot stand in for or obscure its request accounting.
      answer([running]);
      const before = github.calls.length;
      const comparison = await rawRequest({
        url: `${dashboard.baseURL}${authenticatedReadEndpoint}?source=open-dough&intent=ci-comparison&identity=${encodeURIComponent(setup.identity)}`,
        headers: { Origin: dashboard.origin },
      });
      expect(comparison.status).toBe(200);
      const live = mode === "trunk" ? "provisional" : "branch";
      expect(JSON.parse(comparison.body) as unknown).toMatchObject({
        kind: "comparison",
        [live]: {
          kind: "running",
          revision: tip,
          adapterAttempt: { runId: "pipeline", attemptId: "still-running" },
        },
      });
      expect(github.calls.slice(before)).toEqual([]);
      expect(adapter.discoverRequests()).toEqual(
        expect.arrayContaining(
          [...new Set(["main", branch])].map((asked) => ({
            operation: "discover",
            check: { repo: "terryyin/open-dough", branch: asked },
          })),
        ),
      );
      expect(adapter.discoverRequests()).toHaveLength(
        branch === "main" ? 1 : 2,
      );
      expect(adapter.jobsRequests()).toEqual([
        {
          operation: "jobs",
          check: { repo: "terryyin/open-dough", branch: "main" },
          attempt: {
            runId: "baseline",
            attemptId: "before",
            sha: setup.baseline,
          },
        },
      ]);

      answer([ancestor, running]);
      const { intent, panel } = await selectTakenStoryForCiComparison(page);
      const row = panel.getByRole("row").filter({
        has: page.getByRole("rowheader", {
          name: mode === "trunk" ? "Provisional" : "Branch",
          exact: true,
        }),
      });
      await expect(row).toContainText(shortSha(completed));
      await expect(row).toContainText("provisional");
      await expect(row).toContainText("ancestor");
      await expect(row).toContainText("a later attempt is still running");
      await expect(comparisonReading(row).wallTimes).toHaveText("6 min 30 s");
      await expect(comparisonReading(panel).wallTimes.first()).toHaveText(
        "Not recorded",
      );
      await expect(comparisonReading(panel).identities.last()).toHaveText(
        notLandedYetExplanation,
      );
      if (mode === "trunk") {
        await test.step("When I open the published file's Proof", async () => {
          await browseStoryFiles(intent);
          await intentReviewFiles(intent).choose("Added src/trunk-story.ts");
          await fileReadingTab(intent, "Proof").click();
        });
        await test.step("Then its Proof names the measured ancestor and explains the file's gap", async () => {
          await expect(proofRegion(intent)).toContainText(shortSha(completed));
          await expect(proofRegion(intent)).toContainText(
            "No file-level CI evidence for this file.",
          );
        });
      }
    },
  );
}
