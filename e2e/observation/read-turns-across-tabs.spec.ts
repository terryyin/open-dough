// Two tabs of one dashboard opening different projects never have more than
// eight reads under way at GitHub together (github-request-admission.mjs):
// while GitHub holds every plan commit-time answer, eight reach it and the tabs' other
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
import { publishes } from "../../dashboard/test-support/support/fakeGitHub.ts";
import { describedFiles } from "../../dashboard/test-support/describedRevisions.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import { renderSlicePlan } from "../../Distribution/tests/support/published-plan.mjs";
import type { GhRequest } from "../../dashboard/test-support/support/ghRequest.ts";
import { heldInTurn } from "../../dashboard/test-support/support/heldGitHubAnswer.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { noteRequestsInEveryPage } from "../../dashboard/test-support/pageRequestNotes.ts";
import { authenticatedReadEndpoint } from "../../dashboard/src/authenticatedReadRules.ts";

// A project whose backlog names six Taken stories with separate plan histories.
function project(name: string) {
  const titles = Array.from(
    Array(6).keys(),
    (index) => `${name} story ${String(index + 1)}`,
  );
  const seed = (index: number) =>
    `seeds/SEED-${String(900 + index)}-${name.toLowerCase()}.md`;
  const plan = (index: number) =>
    `slice-plans/${String(900 + index)}-${name.toLowerCase()}/PLAN.md`;
  const files: Record<string, string> = {
    ".planning/open-dough.json": "{}\n",
  };
  const taken = titles.map((title, index) =>
    makeMe.aBacklogEntry
      .with({
        identity: `SEED-${String(900 + index)}#story`,
        title,
        href: `${seed(index)}#story`,
      })
      .please(),
  );
  const countedPlan = renderSlicePlan(
    makeMe.aSlicePlan
      .with({
        slices: [
          makeMe.aPlanSlice
            .with({
              index: 1,
              name: "First slice",
              proof: "Read when its turn comes.",
            })
            .please(),
        ],
      })
      .please(),
    { heading: "Slices" },
  );
  taken.forEach((entry, index) => {
    files[`.planning/${seed(index)}`] = `# ${name}

${renderStorySection(entry, {
  goal: `${entry.title} is read once its turn comes.`,
})}`;
    files[`.planning/${plan(index)}`] = countedPlan;
  });
  return {
    published: publishes({
      files: describedFiles({
        backlog: { taken },
        files,
        storyStates: taken.map((entry, index) => ({
          identity: entry.identity,
          href: entry.href,
          ...makeMe.aStoryPreparation.plannedIn(`../${plan(index)}`).please(),
        })),
      }),
      committed: Object.fromEntries(
        Array.from(taken.keys(), (index) => [
          `.planning/${plan(index)}`,
          new Date("2026-10-07T08:55:00.000Z"),
        ]),
      ),
    }),
    membership: { taken: titles, backlog: [] },
  };
}

const isPlanTime = (request: GhRequest) => request.kind === "commit-list";

// How many reads the tabs have sent the local boundary and not yet had
// answered.
function boundaryReadsPending(tabs: readonly Page[]): () => number {
  let pending = 0;
  const isRead = (request: Request) =>
    new URL(request.url()).pathname === authenticatedReadEndpoint;
  for (const tab of tabs) {
    tab.on("request", (request) => {
      if (isRead(request)) pending += 1;
    });
    const ended = (request: Request) => {
      if (isRead(request)) pending -= 1;
    };
    tab.on("requestfinished", ended);
    tab.on("requestfailed", ended);
  }
  return () => pending;
}

// Tabs of one browser context share its six connections to the dashboard,
// so the second tab opens in a browser context of its own: together they can
// ask more than eight reads at once.
test("two tabs opening different projects while GitHub holds its answers never have more than eight reads there together, and both settle once answered", async ({
  page,
  browser,
  dashboard,
}) => {
  const at = new Date("2026-10-07T09:00:00.000Z");
  await pausePageClockAt(page, at);
  const github = githubFor(page);
  const openDough = project("Dough");
  const doughnut = project("Doughnut");
  const heldDough = heldInTurn(openDough.published, isPlanTime);
  const heldDoughnut = heldInTurn(doughnut.published, isPlanTime);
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
    const pending = boundaryReadsPending([page, other]);
    await page.goto("/?project=open-dough");
    await other.goto("/?project=doughnut");

    // Eight reach GitHub, and the tabs still wait on more than that.
    await expect
      .poll(() => heldDough.held() + heldDoughnut.held(), { timeout: 10_000 })
      .toBe(8);
    await expect.poll(pending, { timeout: 10_000 }).toBeGreaterThan(8);
    expect(heldDough.held() + heldDoughnut.held()).toBe(8);
    expect(heldDough.held()).toBeGreaterThan(0);
    expect(heldDoughnut.held()).toBeGreaterThan(0);
    const pinnedReads = github.calls.flatMap(({ request }) =>
      request.kind === "commit-list"
        ? [`${request.repository}@${request.revision}`]
        : [],
    );
    expect(new Set(pinnedReads)).toEqual(
      new Set([
        `${defaultRepository}@${openDough.published.revision}`,
        `${doughnutRepository}@${doughnut.published.revision}`,
      ]),
    );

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
    expect(most()).toBe(8);
  } finally {
    heldDough.releaseAll();
    heldDoughnut.releaseAll();
    await otherContext.close();
  }
});
