import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { passTimeUntilChecked } from "./autoRefreshJourney.ts";
import type { CommittedOrigin } from "./committedOrigin.ts";
import {
  shortRevision,
  expectMembership,
  expectSettledPage,
  parts,
} from "./dashboardPage.ts";
import { untilPageReadsAnswered } from "./pageRequestNotes.ts";
import { planHref } from "./queuedPlanNavigation.ts";
import {
  commitPaths,
  recordState,
  writePlanning,
} from "./storyReadinessCli.ts";
import {
  openDoughProductBacklog,
  plannedBlocked,
  plannedReady,
  planBlockedPath,
  planReadyPath,
  seedRelative,
  unrefined,
  type ReadinessRepo,
} from "./storyReadinessFixture.ts";
import {
  agreeingMembership,
  agreeingTakenPlan,
  publishOpenDoughMembership,
} from "./storyReadinessPublications.ts";
import {
  inspectedDetail,
  slicePlanLink,
  storyCard,
} from "./storyCardControls.ts";
import { expectBadges } from "./storyCardFacts.ts";

export async function expectChangedQueuedAssociations(
  page: Page,
  repo: ReadinessRepo,
  origin: CommittedOrigin,
) {
  const { backlog, readRevision } = parts(page);
  const card = storyCard(backlog, plannedBlocked.title);
  const plan = slicePlanLink(card);
  const publish = (paths: string[], message: string) => {
    const revision = commitPaths(
      repo.directory,
      paths.map((path) => `.planning/${path}`),
      message,
    );
    repo.advanceTo(revision);
    return observe(revision);
  };
  const observe = async (revision: string) => {
    origin.advanceTo(revision);
    await passTimeUntilChecked(page);
    await expect(readRevision).toContainText(shortRevision(revision));
    await expectMembership(page, {
      taken: [plannedReady.title],
      backlog: [unrefined.title, plannedBlocked.title],
    });
    // Settle detail before the next check: otherwise a later pass of page time
    // can interrupt an in-flight detail ask and arm recovery that blocks checks.
    await untilPageReadsAnswered(page);
    return revision;
  };
  await expectSettledPage(page, {
    taken: [plannedReady.title],
    backlog: [unrefined.title, plannedBlocked.title],
  });
  await expectBadges(card, { shown: ["Not ready"] });
  // Source links are in the story's detail, which stays open across the
  // snapshots below.
  await expect(card.getByRole("link")).toHaveCount(0);
  await inspectedDetail(card);
  await expect(plan).toHaveAttribute(
    "href",
    planHref("terryyin/open-dough", repo.revision),
  );

  // Publish a new canonical association with real CLI output, without adding
  // a redundant backlog link. Opening detail observes the refreshed snapshot.
  recordState(repo.directory, plannedBlocked, {
    refinement: "refined",
    approach: "planned",
    plan: "../slice-plans/075-ready/PLAN.md",
  });
  let revision = await publish(
    [seedRelative],
    "Associate queued story with another published plan",
  );
  await expect(plan).toHaveAttribute(
    "href",
    planHref("terryyin/open-dough", revision, planReadyPath),
  );
  await expect(card).toContainText("0 of 5 slices recorded complete");

  writePlanning(
    repo.directory,
    planReadyPath,
    "# Plan\n\nA layout without an ordered-slices section.\n",
  );
  revision = await publish([planReadyPath], "Publish unsupported slice layout");
  await expect(card).toContainText("Plan slices uninterpretable");
  await expect(plan).toHaveAttribute(
    "href",
    planHref("terryyin/open-dough", revision, planReadyPath),
  );

  // Invalid persisted state must cross the actual shared reader. The writer
  // cannot create a path escaping the fixture repository, so corrupt only the
  // recorded source bytes, not any dashboard display object.
  const seed = join(repo.directory, ".planning", seedRelative);
  const original = readFileSync(seed, "utf8");
  writeFileSync(
    seed,
    original.replace(
      '"plan":"../slice-plans/075-ready/PLAN.md"',
      '"plan":"../../../outside/PLAN.md"',
    ),
  );
  await publish([seedRelative], "Publish invalid canonical plan path");
  await expect(plan).toHaveCount(0);
  await expect(card).toContainText("Slice plan ../../../outside/PLAN.md");
  await expect(card).toContainText(
    "Not offered as a link. This does not name a file inside the observed repository.",
  );

  // A planless record and an explicit backlog plan disagree. Neither a normal
  // plan action nor progress from that backlog file can imply agreement.
  writeFileSync(seed, original);
  recordState(repo.directory, plannedBlocked, {
    refinement: "refined",
    approach: "planless",
  });
  writePlanning(
    repo.directory,
    "PRODUCT-BACKLOG.md",
    openDoughProductBacklog(agreeingTakenPlan, {
      queuedPlan: { label: "plan", target: planBlockedPath },
    }),
  );
  revision = await publish(
    [seedRelative, "PRODUCT-BACKLOG.md"],
    "Publish planless versus backlog plan disagreement",
  );
  await expectBadges(card, { shown: ["Plan association conflict"] });
  await expect(plan).toHaveCount(0);
  await expect(
    card.getByRole("link", { name: /^Disputed backlog plan / }),
  ).toHaveAttribute(
    "href",
    planHref("terryyin/open-dough", revision, planBlockedPath),
  );
  await expect(
    card.getByRole("link", { name: /^Disputed story-state plan / }),
  ).toHaveCount(0);
  await expect(card.getByText(/\d of \d slices recorded complete/)).toHaveCount(
    0,
  );

  await observe(
    publishOpenDoughMembership(
      repo,
      agreeingMembership,
      "Remove legacy backlog association from planless story",
    ),
  );
  await expectBadges(card, { shown: ["Planless"] });
  await expect(plan).toHaveCount(0);
  await expect(card).toContainText(
    "No associated plan is recorded for this story",
  );
}
