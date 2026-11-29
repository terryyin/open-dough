// A visible Board can continue after its request owner dies with all turns
// occupied. Git has supplied A's membership, so killing the owner before
// its queued plan time reaches GitHub leaves A and a local clock gap.
// The next check can read B through the replacement owner without
// resending an upstream call or reloading the page.

import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderSlicePlan } from "../../Distribution/tests/support/published-plan.mjs";
import { publishMovingHistory } from "../../dashboard/test-support/publishedMovingOrigin.ts";
import {
  expect,
  githubFor,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectMembership,
  expectPublishedRevision,
  expectSettledPage,
  expectWholeSnapshot,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  callsSince,
  expectSteadyPace,
  passTimeUntilChecked,
  pausePageClock,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  dashboardEntry,
  dashboardStory,
  inspectDashboardStory,
  recordsAt,
} from "../../dashboard/test-support/refreshJourney.ts";
import { heldInTurn } from "../../dashboard/test-support/support/heldGitHubAnswer.ts";
import {
  standingOwner,
  test,
  waitingOnItsCall,
} from "../../dashboard/test-support/support/killableRequestOwnerTest.ts";
import { inspect } from "../../dashboard/test-support/support/readDiagnostics.ts";
import {
  commitTimeRead,
  readAt,
  verifyPublishedBacklog,
} from "../../dashboard/test-support/support/sharedReads.ts";
import {
  isSeed,
  publishedTurns,
  seedPaths,
  turns,
} from "../../dashboard/test-support/support/turnReads.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { doughnutRepository } from "../../dashboard/test-support/doughnutProject.ts";
import {
  commitListFor,
  noConnection,
} from "../../dashboard/test-support/originAnswers.ts";
import { readsOfRepository } from "../../dashboard/test-support/originObservation.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";

const recordPath = ".planning/seeds/SEED-021-progress.md";
const planPath = ".planning/slice-plans/021-dashboard/PLAN.md";
const committed = { [planPath]: new Date("2026-10-07T08:55:00.000Z") };
const titles = { taken: [dashboardStory], backlog: [] };

test("a pinned plan time queued behind a killed request owner fails locally beside A, and the Board reads B through the replacement without a reload or a duplicate call", async ({
  page,
  dashboard,
  afterGitHubStops,
  requestOwner,
  sent,
}) => {
  const github = githubFor(page);
  await pausePageClock(page);
  const history = makeMe.aRepository
    .withRevision("A", {
      backlog: { taken: [dashboardEntry] },
      files: {
        [recordPath]: recordsAt("A")[recordPath] ?? "",
        [planPath]: renderSlicePlan(
          makeMe.aSlicePlan
            .with({
              slices: [
                makeMe.aPlanSlice
                  .with({
                    index: 1,
                    name: "Read the plan",
                    proof: "Browser proof.",
                  })
                  .please(),
              ],
            })
            .please(),
          { heading: "Slices" },
        ),
      },
      storyStates: [
        {
          identity: dashboardEntry.identity,
          href: dashboardEntry.href,
          ...makeMe.aStoryPreparation
            .plannedIn("../slice-plans/021-dashboard/PLAN.md")
            .please(),
        },
      ],
    })
    .withRevision("B", {
      files: { [recordPath]: recordsAt("B")[recordPath] ?? "" },
      storyStates: [
        {
          identity: dashboardEntry.identity,
          href: dashboardEntry.href,
          ...makeMe.aStoryPreparation
            .plannedIn("../slice-plans/021-dashboard/PLAN.md")
            .please(),
        },
      ],
    })
    .please();
  const origin = await publishMovingHistory(
    page,
    history,
    "A",
    afterGitHubStops,
    defaultRepository,
    (answerer) => (call) =>
      call.request.kind === "commit-list" && call.request.path === planPath
        ? Promise.resolve(commitListFor(committed, planPath) ?? noConnection)
        : answerer(call),
  );
  const { A: revisionA, B: revisionB } = origin.revisions;
  const detailAtA = `commit-list ${planPath}@${revisionA}`;
  const detailAtB = `commit-list ${planPath}@${revisionB}`;
  const occupied = publishedTurns();
  const held = heldInTurn(occupied, isSeed);
  github.serve(doughnutRepository, held.answer);
  await verifyPublishedBacklog(dashboard, occupied.revision, "doughnut");
  const before = github.calls.length;
  const providerReads = () =>
    readsOfRepository(callsSince(page, before), defaultRepository);
  const occupiedPaths = seedPaths.slice(0, turns);
  const holding = occupiedPaths.map((path) =>
    readAt(dashboard, {
      source: "doughnut",
      query: commitTimeRead(occupied.revision, path),
    }),
  );
  await expect.poll(held.held).toBe(turns);

  const detail = page.waitForResponse((response) => {
    const { searchParams } = new URL(response.url());
    return (
      searchParams.get("revision") === revisionA &&
      searchParams.get("path") === planPath &&
      searchParams.get("committed") === "last"
    );
  });
  await page.goto("/");
  const { taken, retrievedAt } = parts(page);
  const card = storyCard(taken, dashboardStory);
  await expect(card).toBeVisible();
  await expectPublishedRevision(page, revisionA);
  const retrievedA = (await retrievedAt.getAttribute("datetime")) ?? "";
  expect(retrievedA).not.toBe("");
  await waitingOnItsCall(
    sent,
    `/commits?sha=${revisionA}&path=${encodeURIComponent(planPath)}`,
  );
  expect(providerReads()).not.toContain(detailAtA);

  const killed = standingOwner(requestOwner);
  process.kill(killed.pid, "SIGKILL");
  const failed = await detail;
  expect(failed.status()).toBe(502);
  const message = `The connection to the local GitHub request owner was lost while reading the last commit of ${planPath} at ${revisionA}.`;
  const failure = await failed.text();
  expect(failure).toContain(message);
  expect(JSON.parse(failure)).not.toHaveProperty("recovery");
  for (const advice of ["reload", "endpoint configuration", "restart"])
    expect(failure).not.toContain(advice);
  for (const response of await Promise.all(holding))
    expect(response.status).toBe(502);
  held.releaseAll();
  expect(providerReads()).not.toContain(detailAtA);

  await expect(card).toContainText("Current slice time unavailable:");
  await expectMembership(page, titles);
  await expect(retrievedAt).toHaveAttribute("datetime", retrievedA);

  const generation = Number(/owner\.(\d+)\.json$/.exec(killed.file)?.[1]);
  await expect
    .poll(async () =>
      (await inspect(dashboard)).record.failures.filter(
        ({ pin, category }) => pin === revisionA && category === "commit-time",
      ),
    )
    .toEqual([
      expect.objectContaining({
        kind: "failed-read",
        category: "commit-time",
        failureCategory: "local",
        cause: "owner-unavailable",
        ownerCause: "connection-lost",
        dispatched: false,
        ownerPid: killed.pid,
        ownerGeneration: generation,
      }),
    ]);

  await inspectDashboardStory(page);
  const navigations: string[] = [];
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url());
  });
  origin.advanceTo("B");
  expectSteadyPace(await passTimeUntilChecked(page));
  await expectSettledPage(page, titles);
  await expectWholeSnapshot(page, { revision: revisionB, titles }, [revisionA]);
  await expect(retrievedAt).not.toHaveAttribute("datetime", retrievedA);
  await expect(card).toContainText(`${dashboardStory}, as published at B.`);
  await expect(card).toContainText("Current slice started");
  expect(standingOwner(requestOwner).pid).not.toBe(killed.pid);

  // The formerly unasked A plan time can be read at its original pin, and
  // the calls that reached GitHub before the kill are never sent again.
  const recovered = await readAt(
    dashboard,
    commitTimeRead(revisionA, planPath),
  );
  expect(recovered.status).toBe(200);
  expect(JSON.parse(recovered.body)).toMatchObject({
    committedAt: committed[planPath].toISOString(),
  });
  expect(
    providerReads().filter((read) => read === detailAtA || read === detailAtB),
  ).toEqual([detailAtB, detailAtA]);
  const asked = callsSince(page, before).flatMap(({ request }) =>
    request.kind === "commit-list" && request.repository === doughnutRepository
      ? [request.path]
      : [],
  );
  expect(asked.toSorted()).toEqual(occupiedPaths.toSorted());
  expect(navigations).toEqual([]);
});
