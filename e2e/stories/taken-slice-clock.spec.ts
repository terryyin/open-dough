// Taken slice clocks start at the later of the pinned plan commit and Take.
// The page clock advances only when the journey moves it.

import type { Locator, Page } from "@playwright/test";
import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectMembership,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import { untilPageReadsAnswered } from "../../dashboard/test-support/pageRequestNotes.ts";
import { collectAuthenticatedReads } from "../../dashboard/test-support/support/historicalCreditReads.ts";
import {
  authenticatedReadRoute,
  holdAuthenticatedReadsWhere,
  missingClockHistory,
} from "../../dashboard/test-support/holdAuthenticatedReads.ts";
import {
  afterTake,
  beforeProfiles,
  committedClockRecords,
  justTaken,
  opened,
  planPath,
  profilePath,
  repository,
  stories,
  takes,
  timeUnread,
} from "../../dashboard/test-support/sliceClockRecords.ts";

const noProfileLabel = "no agent profile records the Take";

// Opens the dashboard once every Taken card's clock has been read.
async function openedTaken(page: Page) {
  await page.goto("/");
  await expectMembership(page, {
    taken: stories.map(({ title }) => title),
    backlog: [],
  });
  await expect(page.getByText("Reading current slice time…")).toHaveCount(0);
  return parts(page);
}

// A clock gap leaves the card's slice progress bar in place.
async function expectBarStays(card: Locator) {
  await expect(
    card.getByRole("img", { name: "1 of 2 slices recorded complete" }),
  ).toBeVisible();
}

test("each Taken card's clock measures from the later of its last plan commit and its Take, ticking with page time", async ({
  page,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  const { published, additionOf } =
    await committedClockRecords(afterGitHubStops);
  const revision = serveCommitted(page, repository, published, published);
  await missingClockHistory(page, revision, planPath("time-unread"));
  const requests = collectAuthenticatedReads(page);
  const clocksAsked = () =>
    requests
      .map((url) => new URL(url).searchParams)
      .filter(
        (query) =>
          query.get("revision") === revision &&
          query.get("committed") === "last",
      )
      .map((query) => query.get("path"));

  const { taken, problem } = await openedTaken(page);
  const card = (title: string) => taken.getByRole("article", { name: title });

  await test.step("a plan committed 12 min ago, after a 30 min old Take, started 12 min ago", async () => {
    await expect(card(afterTake)).toContainText(
      "Current slice started 12 min ago",
    );
    await expect(card(afterTake)).not.toContainText(
      "measured from the last plan commit",
    );
  });

  await test.step("a story Taken 5 min ago, planned two days ago, started 5 min ago at the Take", async () => {
    await expect(card(justTaken)).toContainText(
      "Current slice started 5 min ago",
    );
  });

  await test.step("without a profile, the clock measures from the plan commit and says so", async () => {
    await expect(card(beforeProfiles)).toContainText(
      "Current slice started 40 min ago (measured from the last plan commit; no agent profile records the Take)",
    );
  });

  await test.step("when the plan history names no commit, the clock gap is terminal and the bar stays", async () => {
    await expect(card(timeUnread)).toContainText(
      `Current slice time unavailable: Local Git history does not name a commit while reading the last commit of ${planPath("time-unread")} at ${revision}.`,
    );
    await expectBarStays(card(timeUnread));
    await expect(card(timeUnread)).not.toContainText("Current slice started");
    // Established absence: labeled on the card; does not arm detail recovery.
    await expect(problem).toHaveCount(0);
  });

  await test.step("the page reads each pinned clock, and only each Take's adding commit reaches GitHub", async () => {
    expect([...new Set(clocksAsked())].sort()).toEqual(
      stories.map(({ anchor }) => planPath(anchor)).sort(),
    );
    const asked = () =>
      githubFor(page)
        .calls.flatMap(({ request }) => {
          switch (request.kind) {
            case "commit-list":
              return request.path === ""
                ? []
                : [
                    `${request.perPage === 1 ? "last commit" : "history"} ${request.path}@${request.revision}`,
                  ];
            case "commit":
              return [`commit ${request.sha}`];
            default:
              return [];
          }
        })
        .sort();
    await expect.poll(asked).toEqual(
      Object.keys(takes)
        .map((agent) => `commit ${additionOf(agent)}`)
        .sort(),
    );
  });

  await test.step("60 s more of page time shows 13 min; answered clocks ask nothing of their own", async () => {
    const before = clocksAsked();
    await page.clock.runFor(60_000);
    await expect(card(afterTake)).toContainText(
      "Current slice started 13 min ago",
    );
    await expect(card(justTaken)).toContainText(
      "Current slice started 6 min ago",
    );
    await untilPageReadsAnswered(page);
    expect(clocksAsked()).toEqual(before);
  });

  await test.step("a slice running for hours says hours and minutes, and after 26 hours says 1 d 2 h", async () => {
    await page.clock.fastForward("03:00:00");
    await expect(card(afterTake)).toContainText(
      "Current slice started 3 h 13 min ago",
    );
    await page.clock.fastForward("22:47:00");
    await expect(card(afterTake)).toContainText(
      "Current slice started 1 d 2 h ago",
    );
  });
});

test("when agent profiles cannot be read, the clock is a gap rather than a plan-only clock", async ({
  page,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  // The same records, but the profile directory cannot be listed.
  const { published } = await committedClockRecords(afterGitHubStops);
  serveCommitted(page, repository, published, published);
  const profiles = await holdAuthenticatedReadsWhere(
    page,
    (query) => query.get("agents") === "profiles",
    [],
  );
  profiles.failWith(
    { error: "Published agent profiles are unavailable." },
    { persistent: true },
  );

  const { taken } = await openedTaken(page);
  const card = taken.getByRole("article", { name: afterTake });
  await expect(card).toContainText("Agent profiles could not be read.");
  await expect(card).toContainText(
    "Current slice time unavailable: The Take time cannot be determined because agent profiles could not be read.",
  );
  await expect(card).not.toContainText("Current slice started");
  await expect(taken).not.toContainText(noProfileLabel);
  await expectBarStays(card);
});

test("a Take whose profile addition is not found, or names no usable time, is a clock gap", async ({
  page,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  const { published, additionOf } = await committedClockRecords(
    afterGitHubStops,
    {
      allocations: {
        Akiho: { addition: takes.Akiho, movedIntoPlace: true },
      },
    },
  );
  const revision = serveCommitted(page, repository, published, published);
  // A readable Git commit supplies a date. Keep the client observation for
  // a response without one at the authenticated read boundary.
  await page.route(authenticatedReadRoute, async (route) => {
    const query = new URL(route.request().url()).searchParams;
    const path = profilePath("Yuma");
    if (query.get("committed") !== "added" || query.get("path") !== path) {
      await route.fallback();
      return;
    }
    await route.fulfill({
      json: {
        revision,
        path,
        added: {
          commit: additionOf("Yuma"),
          committerName: takes.Yuma.committer,
          committedAt: null,
          login: null,
        },
      },
    });
  });

  const { taken } = await openedTaken(page);
  const card = (title: string) => taken.getByRole("article", { name: title });
  await expect(card(afterTake)).toContainText(
    "Current slice time unavailable: The Take time cannot be determined: no commit adding the agent profile was found in its recent published history.",
  );
  await expect(card(justTaken)).toContainText(
    "Current slice time unavailable: The Take time cannot be determined: the commit that added the agent profile names no usable commit time.",
  );
  for (const title of [afterTake, justTaken]) {
    await expect(card(title)).not.toContainText("Current slice started");
    await expectBarStays(card(title));
  }
});
