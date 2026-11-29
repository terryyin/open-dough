// A visible Board can continue after its request owner dies with all turns
// occupied. Git has supplied A's membership, so killing the owner before
// its queued allocation lookup reaches GitHub leaves A and a local clock gap.
// The next check can read B through the replacement owner without
// resending an upstream call or reloading the page.

import {
  ownerReplacementPublication,
  takenAtA,
} from "../../dashboard/test-support/ownerReplacementPublication.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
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
  dashboardStory,
  inspectDashboardStory,
} from "../../dashboard/test-support/refreshJourney.ts";
import { heldInTurn } from "../../dashboard/test-support/support/heldGitHubAnswer.ts";
import {
  standingOwner,
  test,
  waitingOnItsCall,
} from "../../dashboard/test-support/support/killableRequestOwnerTest.ts";
import { inspect } from "../../dashboard/test-support/support/readDiagnostics.ts";
import {
  readAt,
  verifyPublishedBacklog,
} from "../../dashboard/test-support/support/sharedReads.ts";
import {
  publishedAllocationTurns,
  turns,
} from "../../dashboard/test-support/support/turnReads.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { doughnutRepository } from "../../dashboard/test-support/doughnutProject.ts";
import {
  profileAdditionRead,
  readsProfileAddition,
  sharedAgentPath,
} from "../../dashboard/test-support/support/sharedAllocationReads.ts";
import { detailHuman } from "../../dashboard/test-support/agentCredit.ts";
import { readsOfRepository } from "../../dashboard/test-support/originObservation.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";

const titles = { taken: [dashboardStory], backlog: [] };

test("a pinned allocation lookup queued behind a killed request owner fails locally beside A, and the Board reads B through the replacement without a reload or a duplicate call", async ({
  page,
  dashboard,
  afterGitHubStops,
  requestOwner,
  sent,
}) => {
  const github = githubFor(page);
  await pausePageClock(page);
  const { origin, revisions, cleanup } = await ownerReplacementPublication();
  afterGitHubStops(cleanup);
  const { A: revisionA, B: revisionB, allocationA, allocationB } = revisions;
  const publishing = await publishCommittedOrigin(page, {
    repoDir: origin,
    revision: revisionA,
    repository: defaultRepository,
    realHistory: true,
  });
  const detailAtA = `commit ${allocationA}`;
  const detailAtB = `commit ${allocationB}`;
  const occupied = await publishedAllocationTurns();
  afterGitHubStops(occupied.cleanup);
  const held = heldInTurn(occupied.published, occupied.matches);
  github.serve(doughnutRepository, held.answer);
  await verifyPublishedBacklog(dashboard, occupied.revision, "doughnut");
  const before = github.calls.length;
  const providerReads = () =>
    readsOfRepository(callsSince(page, before), defaultRepository);
  const occupiedAllocations = occupied.allocations.slice(0, turns);
  const holding = occupiedAllocations.map(({ query }) =>
    readAt(dashboard, { source: "doughnut", query }),
  );
  await expect.poll(held.held).toBe(turns);

  const pinnedAddition = readsProfileAddition(revisionA);
  const detail = page.waitForResponse((response) =>
    pinnedAddition(new URL(response.url()).searchParams),
  );
  await page.goto("/");
  const { taken, retrievedAt } = parts(page);
  const card = storyCard(taken, dashboardStory);
  await expect(card).toBeVisible();
  await expectPublishedRevision(page, revisionA);
  const retrievedA = (await retrievedAt.getAttribute("datetime")) ?? "";
  expect(retrievedA).not.toBe("");
  await waitingOnItsCall(sent, `/commits/${allocationA}`);
  expect(providerReads()).not.toContain(detailAtA);

  const killed = standingOwner(requestOwner);
  process.kill(killed.pid, "SIGKILL");
  const failed = await detail;
  expect(failed.status()).toBe(502);
  const message = `The connection to the local GitHub request owner was lost while reading the commit that added ${sharedAgentPath} at ${revisionA}.`;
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
  await expect(await detailHuman(card)).toContainText(message);
  await expectMembership(page, titles);
  await expect(retrievedAt).toHaveAttribute("datetime", retrievedA);

  const generation = Number(/owner\.(\d+)\.json$/.exec(killed.file)?.[1]);
  await expect
    .poll(async () =>
      (await inspect(dashboard)).record.failures.filter(
        ({ pin, category }) => pin === revisionA && category === "addition",
      ),
    )
    .toEqual([
      expect.objectContaining({
        kind: "failed-read",
        category: "addition",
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
  publishing.advanceTo(revisionB);
  expectSteadyPace(await passTimeUntilChecked(page));
  await expectSettledPage(page, titles);
  await expectWholeSnapshot(page, { revision: revisionB, titles }, [revisionA]);
  await expect(retrievedAt).not.toHaveAttribute("datetime", retrievedA);
  await expect(card).toContainText(`${dashboardStory}, as published at B.`);
  await expect(card).toContainText("Current slice started");
  await expect(await detailHuman(card)).toHaveText(
    "Human developer: Next Developer",
  );
  expect(standingOwner(requestOwner).pid).not.toBe(killed.pid);

  // The formerly unasked A allocation can be read at its original pin, and
  // the calls that reached GitHub before the kill are never sent again.
  const recovered = await readAt(
    dashboard,
    profileAdditionRead(revisionA, sharedAgentPath),
  );
  expect(recovered.status).toBe(200);
  expect(JSON.parse(recovered.body)).toMatchObject({
    added: { commit: allocationA, committedAt: takenAtA },
  });
  expect(
    providerReads().filter((read) => read === detailAtA || read === detailAtB),
  ).toEqual([detailAtB, detailAtA]);
  const asked = callsSince(page, before).flatMap(({ request }) =>
    request.kind === "commit" && request.repository === doughnutRepository
      ? [request.sha]
      : [],
  );
  expect(asked.toSorted()).toEqual(
    occupiedAllocations.map(({ sha }) => sha).sort(),
  );
  expect(navigations).toEqual([]);
});
