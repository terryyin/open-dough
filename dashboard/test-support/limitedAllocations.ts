import type { Page } from "@playwright/test";
import { agentIdentity } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderSlicePlan } from "../../Distribution/tests/support/published-plan.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import { materializeRepository } from "../../Distribution/tests/support/repository-fixture.mjs";
import type {
  RepositoryBuilder,
  RevisionFacts,
} from "../../Distribution/tests/support/repositoryTestData.mjs";
import { authenticatedReadEndpoint } from "../src/authenticatedReadRules.ts";
import { expect } from "./dashboardTest.ts";
import { serveCommitted } from "./committedFiles.ts";
import { publishMain } from "./committedOriginRepo.ts";
import { describedRevisions } from "./describedRevisions.ts";
import { holdAuthenticatedReadsWhere } from "./holdAuthenticatedReads.ts";
import { limiting, waitSeconds } from "./limitedReadingJourney.ts";
import { repository } from "./limitedReadingRecords.ts";
import { publishes } from "./support/fakeGitHub.ts";
import {
  addingCommit,
  readsProfileAddition,
} from "./support/sharedAllocationReads.ts";

const story = (slug: string, title: string, agent: string, human: string) => ({
  slug,
  title,
  agent,
  human,
  planPath: `.planning/slice-plans/264-${slug}/PLAN.md`,
  entry: makeMe.aBacklogEntry
    .with({
      title,
      identity: `SEED-264#${slug}`,
      href: `seeds/SEED-264-${slug}.md#${slug}`,
    })
    .please(),
});

const keptStory = story(
  "kept",
  "A story whose Take is already known",
  "Yui",
  "Kept Allocator",
);
const withheldStories = [
  story(
    "withheld",
    "A story whose Take the limit withheld",
    "Akiho",
    "First Allocator",
  ),
  story(
    "also-withheld",
    "Another story whose Take the limit withheld",
    "Yuma",
    "Second Allocator",
  ),
] as const;
export const unavailableStory = story(
  "unavailable",
  "A story whose allocator lookup could not reach GitHub",
  "Sola",
  "Unavailable Allocator",
);
export const takenAt = new Date("2026-10-07T08:55:00.000Z");
const plannedAt = new Date("2026-10-07T08:50:00.000Z");

// The published revision also holds `doneRecords`, when given.
export async function publishedLimitedAllocations(
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
  {
    besideUnavailable = false,
    withLaterPublication = false,
    doneRecords = [],
  }: {
    besideUnavailable?: boolean;
    withLaterPublication?: boolean;
    doneRecords?: RevisionFacts["doneRecords"];
  } = {},
) {
  const stories = [
    keptStory,
    ...withheldStories,
    ...(besideUnavailable ? [unavailableStory] : []),
  ];
  const counted = renderSlicePlan(
    makeMe.aSlicePlan
      .with({
        slices: [
          makeMe.aPlanSlice
            .with({
              index: 1,
              name: "First slice",
              proof: "Observe the slice clock.",
            })
            .please(),
        ],
      })
      .please(),
    { heading: "Slices" },
  );
  const files = Object.fromEntries(
    stories.flatMap(({ slug, planPath, entry }) => [
      [`.planning/seeds/SEED-264-${slug}.md`, renderStorySection(entry)],
      [planPath, counted],
    ]),
  );
  const planned = makeMe.aRepository.withRevision("plans", {
    backlog: { taken: stories.map(({ entry }) => entry) },
    files,
    storyStates: stories.map(({ planPath, entry }) => ({
      identity: entry.identity,
      href: entry.href,
      ...makeMe.aStoryPreparation
        .plannedIn(planPath.replace(".planning/", "../"))
        .please(),
    })),
    committer: {
      name: "Planner",
      email: "planner@example.test",
      date: plannedAt.toISOString(),
    },
  });
  const publishedHistory = stories
    .reduce<RepositoryBuilder<string>>(
      (repo, { slug, agent, human, entry }) =>
        repo.withRevision(slug, {
          agentProfiles: [
            makeMe.anAgentProfile
              .executing({ name: agent, identity: entry.identity })
              .please(),
          ],
          committer: {
            name: human,
            email: "allocator@example.test",
            date: takenAt.toISOString(),
          },
        }),
      planned,
    )
    .withRevision("published", { doneRecords });
  const history = (
    withLaterPublication
      ? publishedHistory.withRevision("later")
      : publishedHistory
  ).please();
  const { origin, revisions, trunkSha, cleanup } =
    await materializeRepository(history);
  afterGitHubStops(cleanup);
  const revision = withLaterPublication ? revisions["published"] : trunkSha;
  const laterRevision = revisions["later"];
  if (revision === undefined) throw new Error("No published revision.");
  if (withLaterPublication) publishMain(origin, revision);
  const published = publishes(
    {
      ...describedRevisions(history, revisions)["published"],
      committed: Object.fromEntries(
        stories.map(({ planPath }) => [planPath, plannedAt]),
      ),
    },
    { origin, revision },
  );
  const takeOf = ({ slug, title, agent, human }: ReturnType<typeof story>) => {
    const sha = revisions[slug];
    if (sha === undefined) throw new Error(`No published Take for ${slug}`);
    const path = `.planning/${agentIdentity(agent).path}`;
    const readsTake = readsProfileAddition(revision, path);
    return { title, human, path, sha, readsTake, matches: addingCommit(sha) };
  };
  return {
    published,
    laterRevision,
    titles: { taken: stories.map(({ title }) => title), backlog: [] },
    planPaths: stories.map(({ planPath }) => planPath),
    kept: takeOf(keptStory),
    withheld: [takeOf(withheldStories[0]), takeOf(withheldStories[1])] as const,
    takeOf,
  };
}

// Serves `allocations` to the page while `open` opens it, with GitHub
// refusing the first withheld Take, directing a wait of `directed` seconds,
// once the kept Take has reached GitHub. Both withheld Takes are held until
// the plan clocks are answered; the other is let through only once the
// refusal has reached the page.
export async function openedWhileLimited(
  page: Page,
  { published, kept, withheld, planPaths }: LimitedAllocations,
  open: () => Promise<unknown>,
  directed = waitSeconds,
) {
  const [refused, beside] = withheld;
  const answers = limiting(page, published, directed);
  serveCommitted(page, repository, published, answers.answer);
  answers.limit(refused.matches, kept.matches);
  const hold = (which: (query: URLSearchParams) => boolean) =>
    holdAuthenticatedReadsWhere(page, which, []);
  const firstTake = await hold(refused.readsTake);
  const laterTake = await hold(beside.readsTake);
  const clocks = planClocksAnswered(page, published.revision, planPaths);
  const refusal = observedRead(page, refused.readsTake);
  try {
    await open();
    await clocks;
    firstTake.release();
    expect((await refusal).status()).toBe(502);
  } finally {
    firstTake.release();
    laterTake.release();
  }
}

type LimitedAllocations = Awaited<
  ReturnType<typeof publishedLimitedAllocations>
>;

// The limit concerns allocation enrichment. Let the independent plan clocks
// settle through their HTTP boundary first, however the server reads them.
export async function planClocksAnswered(
  page: Page,
  revision: string,
  planPaths: readonly string[],
): Promise<void> {
  await Promise.all(
    planPaths.map(async (path) => {
      const response = await observedRead(
        page,
        (query) =>
          query.get("path") === path &&
          query.get("committed") === "last" &&
          query.get("revision") === revision,
      );
      expect(response.status()).toBe(200);
    }),
  );
}

export function observedRead(
  page: Page,
  matches: (query: URLSearchParams) => boolean,
) {
  return page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === authenticatedReadEndpoint && matches(url.searchParams)
    );
  });
}
