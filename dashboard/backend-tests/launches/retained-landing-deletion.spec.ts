// Deletion after attempt expiry keeps the tombstone when pin cleanup fails,
// then removes only that launch. Late capture stays refused.
import { mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  launchRetentionDays,
  type LaunchRecord,
} from "../../src/launchRecord.ts";
import { handleLanding } from "../../server/launchLandingReporting.ts";
import { heldLandingPins } from "../../server/launchLandingGit.ts";
import {
  keepAttempt,
  keptAttempts,
  replaceAttempts,
} from "../../server/launchAttemptStore.ts";
import { bindRecord } from "../../server/launchRecordBinding.ts";
import { deleteRecord } from "../../server/launchRecordDeletion.ts";
import {
  keptRecords,
  keptSession,
  updateRecord,
} from "../../server/launchRecordStore.ts";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import {
  dashboardOrigin,
  dashboardReporting,
} from "../support/publisherDashboardOrigin.ts";
import { keepMoreLaunchRecords } from "../../test-support/support/launchStore.ts";
import { keep, source } from "../support/doneCaptureCase.ts";
import { aDoneCaptureCase } from "../support/doneCaptureCaseBuilder.ts";

const branch = "claude/retained-landing";
const identity = "SEED-413#retained-landing";
const laterReference = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const unrelatedId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const day = 86_400_000;
const expired = (launchRetentionDays + 1) * day;
const deleted = "The reporting session was deleted.";
const absent = "This dashboard accepted no such reporting launch.";
const unreadable = "attempt evidence is unreadable or no longer retained";

const clearedLanding = (record: LaunchRecord): LaunchRecord =>
  Object.fromEntries(
    Object.entries(record).filter(
      ([key]) => key !== "landing" && key !== "landingReporting",
    ),
  ) as LaunchRecord;

test("deletion after attempt expiry keeps the tombstone when pin cleanup fails, then removes only that launch", async () => {
  const {
    checkout,
    worktrees,
    records: { "retained-session": record, "later-session": later },
    work: { retained },
    performWork,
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
    .withIsolatedLaunch("later-session", { launched: 0 }, branch, (launch) =>
      launch
        .adHoc({ title: "Later launch", storyIdentity: identity })
        .reportingThrough({ ...dashboardReporting, reference: laterReference }),
    )
    .please();
  const home = keep(record);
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
  await git(workspace, "push", "--quiet", "origin", "HEAD:refs/heads/main");
  const recorded = await handleLanding(landing, dashboardOrigin, "record");
  expect(recorded).toEqual({ ...prepared, state: "recorded" });

  const { later: laterRevision } = await performWork(
    (at) => makeMe.aCheckoutWork.committing("later", { at: at(0) }),
    { in: branch },
  );
  keepMoreLaunchRecords(home, [later]);
  const laterAttempt = makeMe.anAcceptedAttempt
    .reportingFor(later)
    .landingIn(authority)
    .published(base, identity)
    .settledAt(record.launchedAt)
    .please();
  await keepAttempt(laterAttempt);
  const laterLanding = makeMe.aLandingSubmission
    .forLaunch({ reference: laterAttempt.id, identity })
    .comparing({ base, revision: laterRevision })
    .please();
  await handleLanding(laterLanding, dashboardOrigin, "prepare");
  await git(workspace, "push", "--quiet", "origin", "HEAD:refs/heads/main");
  const laterRecorded = await handleLanding(
    laterLanding,
    dashboardOrigin,
    "record",
  );

  vi.setSystemTime(settled.getTime() + expired);
  await replaceAttempts((stored) => stored);
  expect((await keptAttempts())?.map(({ id }) => id)).toEqual([unrelatedId]);

  const ownPins = { reference: landing.reference };
  const otherPins = { reference: laterLanding.reference };
  const pinsBefore = await heldLandingPins(repository, ownPins);
  const laterPins = await heldLandingPins(repository, otherPins);
  const revisionPin = pinsBefore.find(({ ref }) => ref.endsWith("/revision"));
  if (revisionPin === undefined) throw new Error("No retained revision pin.");
  const lock = path.join(repository, `${revisionPin.ref}.lock`);
  mkdirSync(path.dirname(lock), { recursive: true });
  writeFileSync(lock, "", { flag: "wx" });
  try {
    await expect(deleteRecord(source, record.session)).rejects.toThrow(
      "cannot lock ref",
    );
  } finally {
    unlinkSync(lock);
  }

  const tombstone = await keptSession(source, record.session);
  if (tombstone === undefined)
    throw new Error("Expected the deletion tombstone.");
  expect(tombstone.landingReporting?.deletedAt).toBeDefined();
  expect(tombstone.landing?.repository).toBe(repository);
  expect(tombstone.landing?.receipt).toBe(recorded.receipt);
  expect(await heldLandingPins(repository, ownPins)).toEqual(pinsBefore);
  await expect(
    handleLanding(landing, dashboardOrigin, "record"),
  ).rejects.toMatchObject({ status: 409, message: deleted });

  const stale = clearedLanding(tombstone);
  await updateRecord(source, stale);
  await expect(bindRecord(source, stale)).rejects.toThrow(unreadable);
  expect(
    (await keptSession(source, record.session))?.landingReporting?.deletedAt,
  ).toBe(tombstone.landingReporting?.deletedAt);
  await expect(
    handleLanding(landing, dashboardOrigin, "record"),
  ).rejects.toMatchObject({ status: 409, message: deleted });

  expect(await deleteRecord(source, record.session)).toBe(true);
  expect(await heldLandingPins(repository, ownPins)).toEqual([]);
  expect(await keptSession(source, record.session)).toBeUndefined();
  const remaining = await keptRecords(source);
  expect(remaining).toHaveLength(1);
  expect(remaining[0]?.landing?.receipt).toBe(laterRecorded.receipt);
  expect(remaining[0]?.session.sessionId).toBe(later.session.sessionId);
  expect(await heldLandingPins(repository, otherPins)).toEqual(laterPins);
  await expect(
    handleLanding(landing, dashboardOrigin, "record"),
  ).rejects.toMatchObject({ status: 404, message: absent });
  expect(await updateRecord(source, stale)).toBe(false);
  await expect(bindRecord(source, stale)).rejects.toThrow(unreadable);
  expect(await keptRecords(source)).toEqual(remaining);
});
