// Assignments keep their credited humans across a publication that touches
// none of their agent profiles: once the page credited seven assignments to
// one human at revision A, the check that finds B shows each credit again on
// its card, its detail, and the roster without asking GitHub for allocation
// history or another account lookup. A later modification keeps the original
// credit. A profile removed and re-added with identical text credits the new
// adding commit's committer and time. The origin supplies the Git history and
// fake GitHub matches accounts to commits and serves their avatars.

import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import type { Page } from "@playwright/test";
import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  shortRevision,
  expectMembership,
  parts,
  rosterParts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import {
  credit,
  detailHuman,
} from "../../dashboard/test-support/agentCredit.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import {
  untilPageReadsAnswered,
  untilPublishedWorkRead,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { avatarPathsRead } from "../../dashboard/test-support/avatarAnswers.ts";
import {
  avatarHost,
  creditedAvatar,
} from "../../dashboard/test-support/agentAttributionRecords.ts";
import { passTimeUntilChecked } from "../../dashboard/test-support/autoRefreshJourney.ts";
import { rawRequest } from "../../dashboard/test-support/support/rawHttp.ts";
import {
  additionOf,
  agents,
  creditHistory,
  creditDetails,
  creditMoves,
  human,
  opened,
  planned,
  profileOf,
  readder,
  repository,
  titleOf,
  type Move,
} from "../../dashboard/test-support/assignmentCreditRecords.ts";

// The planned card's clock runs from its plan's last commit, half an hour
// before the page opened, until a Take is recorded later.
const sincePlan = /Current slice started 3\d min ago/;
const sinceReadded = /Current slice started 1\d min ago/;

// The page once every card, its detail, and the roster credit `credits`
// (the one human where none is given) at `at`, and the planned card's slice
// clock says when it started, as page time passes with each check.
async function expectCreditedAt(
  page: Page,
  at: string,
  credits: Readonly<Record<string, string>>,
  clock: RegExp,
) {
  const { taken, readRevision } = parts(page);
  const { member, opener, back } = rosterParts(page);
  await untilPublishedWorkRead(page);
  await expect(readRevision).toContainText(shortRevision(at));
  await expectMembership(page, { taken: agents.map(titleOf), backlog: [] });
  for (const agent of agents) {
    const card = storyCard(taken, titleOf(agent));
    await expect(credit(credit(card).line).humanName).toHaveText(
      credits[agent] ?? human,
    );
    await expect(await detailHuman(card)).toHaveText(
      `Human developer: ${credits[agent] ?? human}`,
    );
  }
  await expect(storyCard(taken, titleOf(planned))).toContainText(clock);
  await opener(`${agents[0]}-chan`).click();
  for (const agent of agents) {
    await expect(credit(member(`${agent}-chan`)).human).toHaveText(
      `Human developer: ${credits[agent] ?? human}`,
    );
  }
  await back.click();
  await expect(page.getByText("Reading current slice time…")).toHaveCount(0);
  // Shown credits stay while a new revision is read, so only the page's own
  // reads say that read has ended.
  await untilPageReadsAnswered(page);
}

test("seven assignments keep their credit through unrelated and modifying commits, and a re-added profile credits the new addition", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  const github = githubFor(page);
  github.serveAvatars(avatarHost);
  const origin = await publishCommittedFileHistory(page, creditHistory, {
    repository,
    trunk: "A",
    details: creditDetails,
    afterGitHubStops,
  });
  const { toB, toC, toD } = creditMoves(origin);
  const routed = () =>
    remoteBranchHead(gitHubRepositoryUrl(repository), "refs/heads/main", {
      cwd: dashboard.home,
      env: { HOME: dashboard.home },
      maxBuffer: 4096,
    });
  expect(await routed()).toBe(origin.revisions.A);
  const initialAdditions = agents.map((agent) => origin.revisions[agent]);
  const addingCommits = new Set([...initialAdditions, origin.revisions.D]);
  const accountLookups = (from: number) =>
    github.calls
      .slice(from)
      .flatMap(({ request }) =>
        request.kind === "commit" && addingCommits.has(request.sha)
          ? [request.sha]
          : [],
      );
  // Move the ref and observe account requests once the page has caught up.
  const published = async (
    { at, by }: Move,
    credits: Readonly<Record<string, string>>,
    clock: RegExp,
  ) => {
    const before = github.calls.length;
    origin.moveTrunk(at, by);
    expect(await routed()).toBe(at.revision);
    await passTimeUntilChecked(page);
    await expectCreditedAt(page, at.revision, credits, clock);
    return accountLookups(before);
  };

  await page.goto("/");
  await expectCreditedAt(page, origin.revisions.A, {}, sincePlan);
  expect(accountLookups(0).sort()).toEqual(initialAdditions.toSorted());

  await test.step("an unrelated publication keeps every credit without another account lookup", async () => {
    expect(await published(toB, {}, sincePlan)).toEqual([]);
    // Each assignment's addition at B is still its own commit, answered
    // from what the boundary holds.
    const before = github.calls.length;
    for (const agent of agents) {
      const response = await rawRequest({
        url: `${dashboard.baseURL}/__authenticated-read?source=open-dough&revision=${toB.at.revision}&path=${encodeURIComponent(profileOf(agent))}&committed=added`,
        headers: { Origin: dashboard.origin },
      });
      expect(JSON.parse(response.body)).toMatchObject({
        revision: toB.at.revision,
        added: {
          commit: additionOf(agent, origin.revisions).sha,
          committerName: human,
          login: "terryyin",
        },
      });
    }
    expect(accountLookups(before)).toEqual([]);
    // The one human's avatar was read once, whichever assignment shows it.
    expect(
      avatarPathsRead(github.avatarReads).filter(
        (read) => read === creditedAvatar,
      ),
    ).toHaveLength(1);
  });

  await test.step("a modified profile keeps its credit without another account lookup", async () => {
    expect(await published(toC, {}, sincePlan)).toEqual([]);
  });

  await test.step("a profile removed and re-added with identical text credits the re-adding commit's committer and time", async () => {
    expect(await published(toD, { [planned]: readder }, sinceReadded)).toEqual([
      origin.revisions.D,
    ]);
  });
  expect(
    github.calls.filter(
      ({ request }) =>
        request.kind === "commit-list" &&
        request.path.startsWith(".planning/agents/"),
    ),
  ).toEqual([]);
});
