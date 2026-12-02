// Published session cases and their typed Review reads without launch history.
import { renameSync } from "node:fs";
import { onTestFinished, vi } from "vitest";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import {
  commitDeclaredRevision,
  integrationDeveloper,
} from "../../../Distribution/tests/support/repository-revision-commit.mjs";
import {
  backlogPath,
  type RepositoryBuilder,
} from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { sessionRecordPathBeside } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import {
  appendConfiguredProject,
  mountProjectConfiguration,
} from "../../server/projectConfiguration.ts";
import { syncedReviewRepository } from "../../server/reviewRepository.ts";
import { knownSource } from "../../server/sessionAdmission.ts";
import { reviewedFileDiff } from "../../server/storyReviewFileResponse.ts";
import { storyReview } from "../../server/storyReview.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { reviewedFileInput } from "../../server/storyReviewInput.ts";
import { aDoneCaptureCase } from "./doneCaptureCaseBuilder.ts";
import { fixtureRepository, stubFixtureHome } from "./fixtureHome.ts";

export const publishedIdentity = "SEED-021#review-published-session";

export type Pair = { readonly base: string; readonly candidate: string };

export const recordPublished = (
  repository: string,
  record: { readonly sessionId: string },
  committer = integrationDeveloper,
) =>
  commitDeclaredRevision(repository, {
    committer,
    files: {
      [sessionRecordPathBeside(backlogPath, record.sessionId)]:
        `${JSON.stringify(record)}\n`,
    },
  });

export const publishedAt = (
  repository: string,
  revision: string,
  sessionId: string,
  first: Pair,
) => ({
  source: { repository, revision, backlogPath },
  sessionId,
  ...first,
});

export const sessionEdit = (history: RepositoryBuilder<"base">) =>
  history.withRevision("session edit", { files: { "notes.md": "edited\n" } });

// The session record is followed by one unrelated trunk revision.
export async function aPublishedSession(range?: Pair) {
  const { checkout } = await aDoneCaptureCase()
    .withHistory(sessionEdit)
    .please();
  const repository = checkout.integration;
  const recorded = range ?? {
    base: checkout.base,
    candidate: checkout.revisions["session edit"],
  };
  const record = makeMe.aSessionRecord
    .closing(recorded)
    .forStory(publishedIdentity)
    .please();
  await recordPublished(repository, record);
  const revision = await commitDeclaredRevision(repository, {
    name: "later trunk",
    files: { "later.md": "later\n" },
  });
  return publishedAt(repository, revision, record.sessionId, recorded);
}

type PublishedSession = ReturnType<typeof publishedAt>;

type Chosen = { identity?: string; together?: string[] };
const subjectOf = (
  published: string,
  { identity = publishedIdentity, together }: Chosen,
) => ({
  source: "open-dough",
  identity,
  published,
  ...(together === undefined ? {} : { together }),
});

// The review of the published session, or of another UUID, at the selected
// range unless the first; combined with the sessions chosen `together`.
export const read = (
  published: PublishedSession,
  {
    session = published.sessionId,
    run,
    ...chosen
  }: Chosen & { session?: string; run?: string } = {},
) =>
  storyReview(
    {
      read: {
        subject: subjectOf(session, chosen),
        ...(run === undefined ? {} : { run }),
      },
      published: published.source,
      now: new Date(),
    },
    new AbortController().signal,
    { refresh: new ProjectRefresh() },
  );

// A file read of the published session's first recorded pair unless named.
export const readFile = (
  published: PublishedSession,
  {
    baseline = published.base,
    tree = published.candidate,
    path,
    ...chosen
  }: Chosen & { baseline?: string; tree?: string; path: string },
) =>
  reviewedFileDiff(
    {
      read: {
        subject: subjectOf(published.sessionId, chosen),
        baseline,
        tree,
        path,
      },
      published: published.source,
      now: new Date(),
    },
    new AbortController().signal,
  );

// The origin holds the session before this machine's first Review sync.
async function aConfiguredPublishedSession() {
  const { checkout } = await aDoneCaptureCase()
    .withHistory((history) =>
      sessionEdit(history).withRevision("published backlog", {
        files: { [backlogPath]: "# Product Backlog\n" },
      }),
    )
    .withOrigin()
    .please();
  const { integration, fixture, base, revisions } = checkout;
  const origin = "origin" in checkout ? checkout.origin : undefined;
  if (typeof origin !== "string")
    throw new Error("Missing the declared origin.");
  stubFixtureHome(fixture, origin);
  const unmount = mountProjectConfiguration("development");
  onTestFinished(() => {
    unmount();
    vi.unstubAllEnvs();
  });
  const recorded = { base, candidate: revisions["session edit"] };
  const record = makeMe.aSessionRecord
    .closing(recorded)
    .forStory(publishedIdentity)
    .please();
  const recordedAt = await recordPublished(integration, record);
  await git(integration, "push", "--quiet", "origin", "main");
  appendConfiguredProject(
    makeMe.aConfiguredProject
      .with({
        id: "open-dough",
        label: "Open Dough",
        repository: fixtureRepository,
        backlogPath,
        localPath: `${integration}-retired`,
      })
      .please(),
  );
  return {
    fixture,
    integration,
    origin,
    recordedAt,
    sessionId: record.sessionId,
    source: knownSource("open-dough"),
    ...recorded,
  };
}

// A configured project whose published session this machine never synced,
// with its execution checkout retired and its origin unreachable.
export async function aNeverSyncedPublishedSessionOffline() {
  const { integration, origin, sessionId } =
    await aConfiguredPublishedSession();
  renameSync(integration, `${integration}-retired`);
  renameSync(origin, `${origin}-unreachable`);
  return { sessionId };
}

// A configured project, mounted for the test, whose Review repository last
// synced origin/main at a session record, while origin has since advanced
// past it with an unrelated file and a later session's record, and the
// execution checkout is retired.
export async function aSyncedPublishedSession() {
  const { integration, ...configured } = await aConfiguredPublishedSession();
  const repository = await syncedReviewRepository(
    configured.source,
    new AbortController().signal,
  );
  const { base, candidate } = configured;
  const unsynced = makeMe.aSessionRecord
    .closing({ base, candidate })
    .forStory(publishedIdentity)
    .please();
  await recordPublished(integration, unsynced);
  const advanced = await commitDeclaredRevision(integration, {
    files: { "later.md": "later\n" },
  });
  await git(integration, "push", "--quiet", "origin", "main");
  renameSync(integration, `${integration}-retired`);
  return {
    ...configured,
    repository,
    advanced,
    unsyncedSessionId: unsynced.sessionId,
    writer: `${integration}-retired`,
  };
}

export const readAdmittedFile = async (
  session: string,
  pair: Pair,
  path: string,
) => {
  const signal = new AbortController().signal;
  const input = await reviewedFileInput(
    {
      subject: {
        source: "open-dough",
        identity: publishedIdentity,
        published: session,
      },
      baseline: pair.base,
      tree: pair.candidate,
      path,
    },
    signal,
  );
  return reviewedFileDiff(input, signal);
};
