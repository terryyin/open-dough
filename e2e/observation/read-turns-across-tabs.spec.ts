// Two tabs of one dashboard opening different projects never have more than
// eight reads under way at GitHub together (github-request-admission.mjs):
// while GitHub holds every allocation lookup, eight reach it and the tabs' other
// reads wait their turn; once the answers come, both tabs settle on their
// projects' facts. The page, its local read boundary, and the `gh`
// invocation are the production ones. The bound itself, turn by turn:
// ../../dashboard/backend-tests/observation/authenticated-read-request-turns.spec.ts.

import type { Page, Request } from "@playwright/test";
import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectSettledPage,
  parts,
  shortRevision,
} from "../../dashboard/test-support/dashboardPage.ts";
import { doughnutRepository } from "../../dashboard/test-support/doughnutProject.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { allocationTurnProject } from "../../dashboard/test-support/allocationTurnProject.ts";
import { heldInTurn } from "../../dashboard/test-support/support/heldGitHubAnswer.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { noteRequestsInEveryPage } from "../../dashboard/test-support/pageRequestNotes.ts";
import { turns } from "../../dashboard/test-support/support/turnReads.ts";
import { authenticatedReadEndpoint } from "../../dashboard/src/authenticatedReadRules.ts";

// Pin and path for each addition the tabs send to the local boundary, plus
// how many are still awaiting an answer.
function allocationReads(tab: Page) {
  const asked: string[] = [];
  const pending = new Set<Request>();
  tab.on("request", (request) => {
    const url = new URL(request.url());
    if (
      url.pathname === authenticatedReadEndpoint &&
      url.searchParams.get("committed") === "added"
    ) {
      pending.add(request);
      asked.push(
        `${url.searchParams.get("path") ?? ""}@${url.searchParams.get("revision") ?? ""}`,
      );
    }
  });
  const ended = (request: Request) => {
    pending.delete(request);
  };
  tab.on("requestfinished", ended);
  tab.on("requestfailed", ended);
  return { asked, pending: () => pending.size };
}

// Tabs of one browser context share its six connections to the dashboard,
// so the second tab opens in a browser context of its own: together they can
// ask more than eight reads at once.
test("two tabs opening different projects while GitHub holds its answers never have more than eight reads there together, and both settle once answered", async ({
  page,
  browser,
  dashboard,
  afterGitHubStops,
}) => {
  const at = new Date("2026-10-07T09:00:00.000Z");
  await pausePageClockAt(page, at);
  const github = githubFor(page);
  const openDough = await allocationTurnProject("Dough");
  afterGitHubStops(openDough.cleanup);
  const doughnut = await allocationTurnProject("Doughnut");
  afterGitHubStops(doughnut.cleanup);
  const heldDough = heldInTurn(openDough.published, openDough.matches);
  const heldDoughnut = heldInTurn(doughnut.published, doughnut.matches);
  github.serve(defaultRepository, heldDough.answer);
  github.serve(doughnutRepository, heldDoughnut.answer);
  const routedTrunk = (repository: string) =>
    remoteBranchHead(gitHubRepositoryUrl(repository), "refs/heads/main", {
      cwd: dashboard.home,
      env: { HOME: dashboard.home },
      maxBuffer: 4096,
    });
  expect(await routedTrunk(defaultRepository)).toBe(
    openDough.published.revision,
  );
  expect(await routedTrunk(doughnutRepository)).toBe(
    doughnut.published.revision,
  );
  const most = github.observeUnanswered();

  const otherContext = await browser.newContext({ baseURL: dashboard.baseURL });
  try {
    await noteRequestsInEveryPage(otherContext);
    const other = await otherContext.newPage();
    await pausePageClockAt(other, at);
    const openDoughReads = allocationReads(page);
    const doughnutReads = allocationReads(other);
    await page.goto("/?project=open-dough");
    await other.goto("/?project=doughnut");

    // Eight reach GitHub, and the tabs still wait on more than that.
    await expect
      .poll(() => heldDough.held() + heldDoughnut.held(), { timeout: 10_000 })
      .toBe(turns);
    await expect
      .poll(() => openDoughReads.pending() + doughnutReads.pending(), {
        timeout: 10_000,
      })
      .toBeGreaterThan(turns);
    expect(heldDough.held() + heldDoughnut.held()).toBe(turns);
    expect(heldDough.held()).toBeGreaterThan(0);
    expect(heldDoughnut.held()).toBeGreaterThan(0);

    heldDough.releaseAll();
    heldDoughnut.releaseAll();
    await expectSettledPage(page, openDough.membership);
    await expectSettledPage(other, doughnut.membership);
    await expect(parts(page).readRevision).toContainText(
      shortRevision(openDough.published.revision),
    );
    await expect(parts(other).readRevision).toContainText(
      shortRevision(doughnut.published.revision),
    );
    for (const tab of [page, other])
      await expect(
        tab.getByText("Current slice started 5 min ago", { exact: false }),
      ).toHaveCount(6);
    for (const [repository, fixture, reads] of [
      [defaultRepository, openDough, openDoughReads],
      [doughnutRepository, doughnut, doughnutReads],
    ] as const) {
      const addedShas = github.calls.flatMap(({ request }) =>
        request.kind === "commit" && request.repository === repository
          ? [request.sha]
          : [],
      );
      expect(addedShas.sort()).toEqual(
        fixture.allocations.map(({ sha }) => sha).sort(),
      );
      expect(reads.asked.sort()).toEqual(
        fixture.allocations
          .map(({ path }) => `${path}@${fixture.published.revision}`)
          .sort(),
      );
    }
    expect(most()).toBe(turns);
  } finally {
    heldDough.releaseAll();
    heldDoughnut.releaseAll();
    await otherContext.close();
  }
});
