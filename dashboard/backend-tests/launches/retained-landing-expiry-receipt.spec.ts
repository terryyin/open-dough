// An aged retained record keeps its original receipt, even once the workspace
// is gone. Recording after normal expiry stays in
// ./retained-landing-after-expiry.spec.ts.
import { readFileSync, rmSync } from "node:fs";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  launchRetentionDays,
  type LaunchRecord,
} from "../../src/launchRecord.ts";
import { deliverCompletion } from "../../server/completionDelivery.ts";
import type { LandingSubmission } from "../../server/launchLandingAdmission.ts";
import { handleLanding } from "../../server/launchLandingReporting.ts";
import { bindRecord } from "../../server/launchRecordBinding.ts";
import {
  keepAttempt,
  keptAttempts,
  replaceAttempts,
} from "../../server/launchAttemptStore.ts";
import {
  keptRecords,
  keptSession,
  replaceKeptSession,
  setRecordDoneAt,
  updateRecord,
} from "../../server/launchRecordStore.ts";
import { machineDashboardPath } from "../../server/machineHome.ts";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import {
  dashboardOrigin,
  dashboardReporting,
} from "../support/publisherDashboardOrigin.ts";
import { source } from "../support/doneCaptureCase.ts";
import { aDoneCaptureCase } from "../support/doneCaptureCaseBuilder.ts";

const branch = "claude/retained-landing";
const identity = "SEED-413#retained-landing";
const unrelatedId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const day = 86_400_000;
const expired = (launchRetentionDays + 1) * day;
const absent = "This dashboard accepted no such reporting launch.";
const unauthorized = "This is not the established launch's authorized landing.";
const attemptsPath = () => machineDashboardPath("launch-attempts.json");
const recordsPath = () => machineDashboardPath("agent-launches.json");

const recordRefused = (
  report: LandingSubmission,
  status: number,
  message: string,
) =>
  expect(
    handleLanding(report, dashboardOrigin, "record"),
  ).rejects.toMatchObject({ status, message });

const clearedLanding = (record: LaunchRecord): LaunchRecord =>
  Object.fromEntries(
    Object.entries(record).filter(
      ([key]) => key !== "landing" && key !== "landingReporting",
    ),
  ) as LaunchRecord;

test("the original receipt survives workspace removal, a stale write and a native replacement, while an expired record stays read-only and is not recreated", async () => {
  const {
    checkout,
    worktrees,
    records: { "retained-session": record },
    work: { retained },
  } = await aDoneCaptureCase()
    .withOrigin()
    .withWorkspace(branch)
    .withIsolatedLaunch("retained-session", { launched: 0 }, branch, (launch) =>
      launch
        .adHoc({ title: "Retained launch", storyIdentity: identity })
        .reportingThrough(dashboardReporting),
    )
    .withWork(
      (at) => makeMe.aCheckoutWork.committing("retained", { at: at(0) }),
      { in: branch },
    )
    .kept()
    .please();
  const { base, gitDirectory: repository } = checkout;
  const workspace = worktrees[branch];
  const authority = makeMe.aLandingAuthority
    .ofRepository(repository)
    .inWorktree({ workspace, branch })
    .forStory(identity)
    .please();
  const attempt = makeMe.anAcceptedAttempt
    .reportingFor(record)
    .landingIn(authority)
    .published(base, identity)
    .settledAt(record.launchedAt)
    .please();
  await keepAttempt(attempt);
  await keepAttempt(
    makeMe.anAcceptedAttempt
      .withId(unrelatedId)
      .adHoc({ instruction: "Unrelated" })
      .acceptedAt(record.launchedAt)
      .reportingTo(dashboardOrigin)
      .please(),
  );
  const landing = makeMe.aLandingSubmission
    .forLaunch({ reference: attempt.id, identity })
    .comparing({ base, revision: retained })
    .please();
  const settled = new Date(record.launchedAt);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(settled.getTime() + day);
  const prepared = await handleLanding(landing, dashboardOrigin, "prepare");
  const completion = await deliverCompletion(
    makeMe.aCompletionSubmission
      .reportingFor({ host: "claude", reference: attempt.id })
      .withOutcome("unfinished")
      .saying("Finish duties remain.")
      .please(),
    dashboardOrigin,
    { reported: () => undefined },
  );
  vi.setSystemTime(settled.getTime() + expired);
  await replaceAttempts((stored) => stored);
  expect((await keptAttempts())?.map(({ id }) => id)).toEqual([unrelatedId]);
  await git(workspace, "push", "--quiet", "origin", "HEAD:refs/heads/main");
  const recorded = await handleLanding(landing, dashboardOrigin, "record");
  expect(recorded).toEqual({ ...prepared, state: "recorded" });
  const captured = await keptSession(source, record.session);
  if (captured?.landing === undefined)
    throw new Error("Expected the retained landing.");
  expect(captured.landing.receipt).toBe(recorded.receipt);
  expect(captured.completion?.receipt).toBe(completion.receipt);
  rmSync(workspace, { recursive: true, force: true });
  expect(await handleLanding(landing, dashboardOrigin, "record")).toEqual(
    recorded,
  );
  await updateRecord(source, clearedLanding(captured));
  const afterStale = await keptSession(source, record.session);
  expect(afterStale?.landing).toEqual(captured.landing);
  expect(afterStale?.landingReporting).toEqual(captured.landingReporting);
  expect(afterStale?.completion).toEqual(captured.completion);
  if (afterStale === undefined)
    throw new Error("Expected the stale write to keep the record.");
  const session = {
    ...afterStale.session,
    sessionId: "replacement-conversation",
  };
  await replaceKeptSession(source, afterStale.session, {
    ...clearedLanding(afterStale),
    session,
  });
  const replaced = await keptSession(source, session);
  expect(replaced?.landing).toEqual(captured.landing);
  expect(replaced?.landingReporting).toEqual(captured.landingReporting);
  expect(await handleLanding(landing, dashboardOrigin, "record")).toEqual(
    recorded,
  );
  await expect(
    bindRecord(source, { ...clearedLanding(afterStale), session }),
  ).rejects.toThrow("attempt evidence is unreadable or no longer retained");
  if (replaced?.request.workflow !== "ad-hoc")
    throw new Error("Expected the ad hoc record.");
  await recordRefused({ ...landing, source: "other-project" }, 404, absent);
  expect(await keptSession(source, session)).toEqual(replaced);
  await updateRecord(source, {
    ...replaced,
    request: { ...replaced.request, storyIdentity: "SEED-413#other" },
  });
  await recordRefused(landing, 409, unauthorized);
  await updateRecord(source, replaced);
  const storyIdentity =
    replaced.request.storyIdentity ?? landing.identity ?? "SEED-413#expiry";
  await updateRecord(source, {
    ...replaced,
    request: {
      source,
      identity: storyIdentity,
      title: replaced.request.title,
      workflow: "execution",
      host: replaced.request.host,
      ...(replaced.request.reporting === undefined
        ? {}
        : { reporting: replaced.request.reporting }),
    },
  });
  await recordRefused(landing, 409, unauthorized);
  await updateRecord(source, replaced);
  expect(await keptSession(source, session)).toEqual(replaced);
  await setRecordDoneAt(
    source,
    session,
    new Date(Date.now() + 31 * day).toISOString(),
  );
  const recordsBefore = readFileSync(recordsPath(), "utf8");
  const attemptsBefore = readFileSync(attemptsPath(), "utf8");
  const { stdout: refsBefore } = await git(repository, "for-each-ref");
  vi.setSystemTime(Date.now() + 62 * day);
  await recordRefused(landing, 404, absent);
  expect(readFileSync(recordsPath(), "utf8")).toBe(recordsBefore);
  expect(readFileSync(attemptsPath(), "utf8")).toBe(attemptsBefore);
  expect((await git(repository, "for-each-ref")).stdout).toBe(refsBefore);
  await updateRecord(source, replaced);
  expect(await keptRecords(source)).toEqual([]);
  await recordRefused(landing, 404, absent);
  expect(await keptRecords(source)).toEqual([]);
  expect((await keptAttempts())?.map(({ id }) => id)).toEqual([unrelatedId]);
  expect((await git(repository, "cat-file", "-t", base)).stdout.trim()).toBe(
    "commit",
  );
});
