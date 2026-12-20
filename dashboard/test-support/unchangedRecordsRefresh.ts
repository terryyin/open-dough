// A published project whose revision B changes only product code after A, and
// what the page shows once every fact of its Taken card is read, shared by
// the specs of what a newly published commit costs and when its cards show.

import { renderSlicePlan } from "../../Distribution/tests/support/published-plan.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { sessionRecordPathBeside } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { authenticatedReadEndpoint } from "../src/authenticatedReadRules.ts";
import { executed } from "./recentlyDoneRecords.ts";
import { commitOf, indices } from "./support/sessionsReplayValues.ts";
import type { Page, Response } from "@playwright/test";
import { expect } from "./dashboardTest.ts";
import { shortRevision, expectMembership, parts } from "./dashboardPage.ts";
import {
  untilPageReadsAnswered,
  untilPublishedWorkRead,
} from "./pageRequestNotes.ts";

export const repository = "terryyin/open-dough";
export const opened = new Date("2026-10-07T09:00:00.000Z");
const committer = (minutes: number) => ({
  name: "Fixture Committer",
  email: "fixture@example.test",
  date: new Date(opened.getTime() - minutes * 60_000).toISOString(),
});

export const backlogPath = ".planning/PRODUCT-BACKLOG.md";
export const seedPath = ".planning/seeds/SEED-271-refresh.md";
export const planPath = ".planning/slice-plans/271-refresh/PLAN.md";
export const settingsPath = ".planning/open-dough.json";
export const donePath = ".planning/done/SEED-270_done.json";

export const takenTitle = "Refresh without rereading";
export const queuedTitle = "Queued beside it";

// A story queued after A, in the same seed.
export const addedTitle = "Newly queued";

const entry = (anchor: string, title: string) =>
  makeMe.aBacklogEntry
    .with({
      identity: `SEED-271#${anchor}`,
      href: `seeds/SEED-271-refresh.md#${anchor}`,
      title,
    })
    .please();
const refreshEntry = entry("refresh", takenTitle);
const queuedEntry = entry("queued", queuedTitle);
const addedEntry = entry("added", addedTitle);
const seedProse = `# Refresh fixture

${renderStorySection(refreshEntry)}
${renderStorySection(queuedEntry)}`;
// The Taken story planned in its plan, recorded in whichever seed text.
const refreshPlanned = {
  identity: refreshEntry.identity,
  href: refreshEntry.href,
  ...makeMe.aStoryPreparation
    .plannedIn("../slice-plans/271-refresh/PLAN.md")
    .please(),
};

const take = makeMe.aRepository.withRevision("take", {
  committer: committer(60),
  agentProfiles: [
    makeMe.anAgentProfile
      .executing({
        name: "Akiho",
        identity: "SEED-271#refresh",
        mode: "trunk",
        branch: "main",
        host: "claude",
      })
      .please(),
  ],
});

const starting = take.withRevision("A", {
  committer: committer(30),
  backlog: {
    taken: [refreshEntry],
    queued: [queuedEntry],
  },
  files: {
    [seedPath]: seedProse,
    "dashboard/src/app.ts": "// Before refresh\n",
    [planPath]: renderSlicePlan(
      makeMe.aSlicePlan
        .withStatuses(["done", "done", "planned", "planned", "planned"])
        .please(),
      { heading: "Slices" },
    ),
    [settingsPath]: "{}\n",
    // An earlier story's record whose text is no done record, so the
    // catalog lists it as one it could not read and Recently done shows
    // no card the refresh waits on.
    [donePath]: `{"note":"an earlier story's done record"}\n`,
  },
  storyStates: [refreshPlanned],
  // The catalog completion rebuilds beside that record.
  doneRecords: [],
});

export const refreshHistory = (addStory = false) =>
  starting
    .withRevision(
      "B",
      addStory
        ? {
            backlog: {
              taken: [refreshEntry],
              queued: [queuedEntry, addedEntry],
            },
            files: {
              [seedPath]: `${seedProse}\n${renderStorySection(addedEntry)}`,
            },
            storyStates: [refreshPlanned],
          }
        : { files: { "dashboard/src/app.ts": "// After refresh\n" } },
    )
    .please();

// The page once the project's membership and every fact the Taken card waits
// on -- its progress, credited human, and slice clock -- are read at
// `revision`.
export async function expectSettledAt(
  page: Page,
  revision: string,
  backlogTitles = [queuedTitle],
) {
  const { taken, readRevision } = parts(page);
  await untilPublishedWorkRead(page);
  await expect(readRevision).toContainText(shortRevision(revision));
  await expectMembership(page, { taken: [takenTitle], backlog: backlogTitles });
  const card = taken.getByRole("article", { name: takenTitle });
  await expect(
    card.getByRole("img", { name: "2 of 5 slices recorded complete" }),
  ).toBeVisible();
  await expect(card).toContainText("Akiho");
  await expect(card).toContainText("Fixture Committer");
  await expect(card).toContainText("Current slice started 30 min ago");
  await expect(page.getByText("Reading preparation…")).toHaveCount(0);
  await expect(page.getByText("Reading plan slices…")).toHaveCount(0);
  await expect(page.getByText("Reading current slice time…")).toHaveCount(0);
  // A card shown before keeps its facts while a new revision is read, so
  // only the page's own reads say that read has ended.
  await untilPageReadsAnswered(page);
}

// A session-only publication over the same planning facts. A retained and
// a newly published session belong to the same visible Done story.
export function sessionPublication(count: number) {
  const story = makeMe.aDoneRecord
    .completed({ ...executed, completedAt: opened.toISOString() })
    .please();
  const session = () => makeMe.aSessionRecord.closedAt(opened.toISOString());
  const kept = session().forStory(story.identity).please();
  const added = session().forStory(story.identity).please();
  const files = (records: (typeof kept)[]) =>
    Object.fromEntries(
      records.map((record) => [
        sessionRecordPathBeside(backlogPath, record.sessionId),
        JSON.stringify(record),
      ]),
    );
  const history = starting
    .withRevision("listed", {
      doneRecords: [story],
      files: files([
        kept,
        // Distinct commit pairs keep the compressed listing larger than the
        // refresh budget without requiring two expensive reads of a larger tree.
        ...indices(count - 1).map((index) =>
          session()
            .closing({
              base: commitOf(`base-${index}`),
              candidate: commitOf(`candidate-${index}`),
            })
            .please(),
        ),
      ]),
    })
    .withRevision("published", { files: files([added]) })
    .please();
  return {
    history,
    kept: kept.sessionId,
    added: added.sessionId,
    story: story.title,
  };
}

// Successful authenticated JSON bodies only. Count encoded payload bytes,
// excluding headers, the revision stream, and machine history traffic.
export function boardTransfers(page: Page) {
  const replies: Response[] = [];
  page.on("response", (response) => {
    if (
      new URL(response.url()).pathname === authenticatedReadEndpoint &&
      response.ok() &&
      response.headers()["content-type"]?.startsWith("application/json")
    )
      replies.push(response);
  });
  return async () => {
    const batch = replies.splice(0);
    const entries = await Promise.all(
      batch.map(async (reply) => ({
        query: new URL(reply.url()).searchParams,
        body: (await reply.json()) as Record<string, unknown>,
        bytes: Number(reply.headers()["content-length"]),
      })),
    );
    const listing = entries.find(
      ({ query }) => query.get("sessions") === "published",
    );
    const unchanged = entries.filter(
      ({ query }) =>
        query.has("agents") ||
        query.get("done") === "catalog" ||
        (query.has("path") && !query.has("committed")) ||
        (query.size === 2 && query.has("revision")),
    );
    return {
      listing: listing?.body,
      listingBytes: listing?.bytes,
      changed: Array.isArray(listing?.body.order)
        ? listing.body.order.filter((item: unknown) => !Array.isArray(item))
        : undefined,
      records: unchanged.map(({ body }) => body),
      bytes: entries.reduce((total, entry) => total + entry.bytes, 0),
      reads: entries.length,
    };
  };
}
