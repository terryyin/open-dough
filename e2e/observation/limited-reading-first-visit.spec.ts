import {
  expect,
  githubFor,
  pausePageClockAt,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectPublishedRevision,
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { detailHuman } from "../../dashboard/test-support/agentCredit.ts";
import { describedFiles } from "../../dashboard/test-support/describedRevisions.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import { publishes } from "../../dashboard/test-support/support/fakeGitHub.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import {
  noticedResumeTime,
  limitedUntil,
} from "../../dashboard/test-support/limitNotice.ts";
import {
  opened,
  repository,
} from "../../dashboard/test-support/limitedReadingRecords.ts";
import { rateLimitedAnswer } from "../../dashboard/test-support/originAnswers.ts";
import { test } from "../../dashboard/test-support/support/ownerClockTest.ts";
import { agentIdentity } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import {
  admittedRateLimitProfile,
  requestRateLimitedProfile,
} from "./rateLimitAllocation.ts";

test("a first Board visit reads from Git during an existing GitHub wait", async ({
  page,
  dashboard,
}) => {
  const { story, agent } =
    await test.step("Given a story taken by Akiho", () => ({
      story: makeMe.aBacklogEntry
        .with({
          title: "Read work published during backoff",
          identity: "SEED-264#read-with-backoff",
          href: "seeds/SEED-264-backoff.md#read-with-backoff",
        })
        .please(),
      agent: "Akiho",
    }));
  const profile =
    await test.step("And the allocation has a GitHub account lookup", () =>
      makeMe.anAgentProfile
        .executing({ name: agent, identity: story.identity })
        .please());
  const revision =
    await test.step("And the story and allocation are available on Git trunk", () => {
      const history = makeMe.aRepository
        .withRevision("published", {
          backlog: { taken: [story] },
          agentProfiles: [profile],
          files: {
            ".planning/seeds/SEED-264-backoff.md": renderStorySection(story),
          },
        })
        .please();
      const published = publishes({ files: describedFiles(history) });
      return serveCommitted(page, repository, published, published);
    });

  const { refusal, retryAfterSeconds } =
    await test.step("And another project's account lookup starts a two-minute GitHub wait", async () => {
      const retryAfterSeconds = 120;
      const refusal = await requestRateLimitedProfile(
        dashboard,
        await admittedRateLimitProfile(dashboard),
        rateLimitedAnswer(429, { "Retry-After": String(retryAfterSeconds) }),
      );
      return { refusal, retryAfterSeconds };
    });
  const providerCalls =
    await test.step("And the request owner reports that the wait stands", () => {
      expect(refusal.status).toBe(502);
      expect(JSON.parse(refusal.body)).toMatchObject({ retryAfterSeconds });
      return githubFor(page).calls.length;
    });

  await test.step("When the developer first visits the Board during the wait", async () => {
    await pausePageClockAt(page, opened);
    await page.goto("/");
  });
  await test.step("Then the Board shows the story from the published revision", async () => {
    await expectSettledPage(page, { taken: [story.title], backlog: [] });
    await expectPublishedRevision(page, revision);
  });
  const resumesAt =
    await test.step("And one notice gives GitHub's resume time", async () => {
      const resumesAt = opened.getTime() + retryAfterSeconds * 1_000;
      expect(await noticedResumeTime(page)).toBe(resumesAt);
      return resumesAt;
    });
  await test.step("And the account detail names the withheld lookup and when it resumes", async () => {
    const until = await limitedUntil(page, resumesAt);
    const path = `.planning/${agentIdentity(agent).path}`;
    await expect(
      await detailHuman(storyCard(parts(page).taken, story.title)),
    ).toHaveText(
      `Human developer unknown. GitHub's rate limit withheld the commit that added ${path} at ${revision}. ${until}`,
    );
  });
  await test.step("And the first visit sends no requests to GitHub", () => {
    expect(githubFor(page).calls.slice(providerCalls)).toEqual([]);
  });
});
