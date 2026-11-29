// Settles one retained launch for the retained landing specs, and records a
// later launch's landing in the same retained repository. The specs call
// handleLanding for the settled launch themselves.
import path from "node:path";
import { onTestFinished, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { settleAttempt } from "../../server/launchAttemptSettlement.ts";
import { keepAttempt } from "../../server/launchAttemptStore.ts";
import { handleLanding } from "../../server/launchLandingReporting.ts";
import { bindRecord } from "../../server/launchRecordBinding.ts";
import { attemptRun } from "../../server/launchRun.ts";
import { OwnedAttempts } from "../../server/ownedAttempts.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import { StartProgress } from "../../server/startProgress.ts";
import { commit, git } from "../../test-support/support/launchLanding.ts";
import { startOrigin } from "../../test-support/support/startOrigin.ts";
import { keepStartedOrigin } from "../../test-support/support/startOriginPreparation.ts";
import { dashboardOrigin } from "../support/publisherDashboardOrigin.ts";

export const source = makeMe.aPublishedSource.openDough.please();
export const unrelatedId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
export const laterReference = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
export const laterSessionId = "later-session";
const repository = makeMe.aRepository.please();

export const prepareRetainedOrigin = async () => {
  const initial = await startOrigin(repository);
  try {
    keepStartedOrigin("claude", repository, initial);
  } finally {
    initial.cleanup();
  }
};

export const settleRetainedLaunch = async () => {
  const origin = await startOrigin(repository);
  onTestFinished(() => {
    origin.cleanup();
  });
  vi.stubEnv("HOME", path.join(origin.machine, "home"));
  const accepted = makeMe.anAcceptedAttempt
    .adHocStart(
      { workspace: "isolated", landing: "auto-land" },
      { instruction: "Session" },
    )
    .reportingTo(dashboardOrigin)
    .please();
  const host = makeMe.aHostSession
    .claude({ sessionId: "retained-session" })
    .named("Session")
    .please();
  const owned = new OwnedAttempts();
  const own = owned.own(accepted.request, accepted);
  const unmount = mountProjectConfiguration("production");
  try {
    await settleAttempt(owned, own, (current, notes) =>
      attemptRun(source, current, {
        notes,
        progress: new StartProgress(),
        doneMarks: { reported: () => undefined },
        native: () => ({
          launch: () =>
            Promise.resolve({
              kind: "launched",
              session: host,
              sessionState: makeMe.aSessionState.loaded("working").please(),
            }),
        }),
      }),
    );
  } finally {
    unmount();
  }
  const { attempt } = own;
  const published = attempt.publication;
  if (
    attempt.outcome?.kind !== "launched" ||
    attempt.settledAt === undefined ||
    published.kind !== "published" ||
    published.identity === undefined ||
    attempt.landingRepository === undefined
  )
    throw new Error("Expected a settled reporting launch.");
  const { workspace, repository: retained } = attempt.landingRepository;
  const base = git(workspace, "ls-remote", "origin", "refs/heads/main").slice(
    0,
    40,
  );
  const revision = commit(workspace, "retained.txt");
  await keepAttempt(
    makeMe.anAcceptedAttempt
      .withId(unrelatedId)
      .adHocStart(
        { workspace: "isolated", landing: "auto-land" },
        { instruction: "Unrelated" },
      )
      .reportingTo(dashboardOrigin)
      .please(),
  );
  const landing = makeMe.aLandingSubmission
    .forLaunch({ reference: attempt.id, identity: published.identity })
    .comparing({ base, revision })
    .please();
  return {
    workspace,
    retained,
    attempt,
    host,
    landing,
    base,
    settled: new Date(attempt.settledAt),
  };
};

type SettledRetainedLaunch = Awaited<ReturnType<typeof settleRetainedLaunch>>;

export const recordLaterLaunch = async ({
  workspace,
  attempt,
  landing,
  base,
  settled,
}: SettledRetainedLaunch) => {
  const authority = attempt.landingRepository;
  const identity = landing.identity;
  if (authority === undefined || identity === undefined)
    throw new Error("Expected the retained authority.");
  const laterLanding = makeMe.aLandingSubmission
    .forLaunch({ reference: laterReference, identity })
    .comparing({ base, revision: commit(workspace, "later.txt") })
    .please();
  const reporting = {
    origin: dashboardOrigin,
    reference: laterReference,
    command: "report",
  };
  await keepAttempt({
    ...makeMe.anAcceptedAttempt
      .withId(laterReference)
      .adHocStart(
        { workspace: "isolated", landing: "auto-land" },
        { instruction: "Later launch" },
      )
      .reportingTo(dashboardOrigin)
      .capturingLanding({ reporting, landingRepository: authority })
      .please(),
    publication: { kind: "published", identity, revision: base },
    settledAt: settled.toISOString(),
  });
  await bindRecord(
    source.id,
    makeMe.aLaunchRecord
      .adHoc({
        title: "Later launch",
        instruction: "Leave this launch",
        storyIdentity: identity,
      })
      .inIsolatedWorkspace({
        workspace: authority.workspace,
        branch: authority.branch,
        startingRevision: base,
        repository: authority.repository,
      })
      .inClaudeSession({ sessionId: laterSessionId })
      .reportingThrough(reporting)
      .please(),
  );
  await handleLanding(laterLanding, dashboardOrigin, "prepare");
  git(workspace, "push", "--quiet", "origin", "HEAD:refs/heads/main");
  return handleLanding(laterLanding, dashboardOrigin, "record");
};
