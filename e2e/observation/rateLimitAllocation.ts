import type { Page } from "@playwright/test";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderAgentProfile } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import type { OriginAnswer } from "../../dashboard/test-support/originAnswers.ts";
import { githubFor } from "../../dashboard/test-support/dashboardTest.ts";
import {
  keepingOrigin,
  publishes,
} from "../../dashboard/test-support/support/publishedRepository.ts";
import {
  addingCommit,
  profileAdditionRead,
  sharedAgentPath,
} from "../../dashboard/test-support/support/sharedAllocationReads.ts";
import {
  readUrl,
  verifyPublishedBacklog,
  type SharedRead,
} from "../../dashboard/test-support/support/sharedReads.ts";

// Use a real allocation in an unselected project so its first account
// lookup reaches GitHub when the case triggers a limit.
function publishedRateLimitProfile() {
  const profile = makeMe.anAgentProfile
    .executing({ name: "Yui", identity: "SEED-264#outside-the-board" })
    .please();
  const published = publishes({
    files: { [sharedAgentPath]: renderAgentProfile(profile) },
  });
  return {
    published,
    path: sharedAgentPath,
    matches: addingCommit(published.revision),
    query: profileAdditionRead(published.revision, sharedAgentPath),
  };
}

// The unselected project uses the same dashboard and GitHub core owner as
// the open Board. Its real published revision makes the lookup admissible.
export async function admittedRateLimitProfile(
  dashboard: Parameters<typeof verifyPublishedBacklog>[0],
) {
  const source = makeMe.aPublishedSource.pygardon.please();
  const allocation = publishedRateLimitProfile();
  dashboard.github.serve(source.repository, allocation.published);
  await verifyPublishedBacklog(
    dashboard,
    allocation.published.revision,
    source.id,
  );
  return { ...allocation, source };
}

export function readRateLimitProfile(page: Page, read: SharedRead) {
  const origin = new URL(page.url()).origin;
  return page.request.get(readUrl(origin, read), {
    headers: { Origin: origin },
  });
}

export async function requestRateLimitedProfile(
  page: Page,
  {
    matches,
    published,
    query,
    source,
  }: Awaited<ReturnType<typeof admittedRateLimitProfile>>,
  refusal: OriginAnswer,
) {
  const github = githubFor(page);
  github.serve(
    source.repository,
    keepingOrigin(
      (call) =>
        matches(call.request) ? Promise.resolve(refusal) : published(call),
      published,
    ),
  );
  try {
    return await readRateLimitProfile(page, { source: source.id, query });
  } finally {
    github.serve(source.repository, published);
  }
}
