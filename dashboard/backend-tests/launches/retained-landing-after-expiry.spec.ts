// Landing capture follows a launch into its retained record after startup
// expiry. The installed publisher's retry is in ./declared-blank-launch-publication.spec.ts.
import { readFileSync } from "node:fs";
import { expect, test, vi } from "vitest";
import {
  git,
  revParse,
} from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { launchRetentionDays } from "../../src/launchRecord.ts";
import {
  keepAttempt,
  keptAttempts,
  replaceAttempts,
} from "../../server/launchAttemptStore.ts";
import { heldLandingPins } from "../../server/launchLandingGit.ts";
import {
  handleLanding,
  machineLandingStores,
} from "../../server/launchLandingReporting.ts";
import { bindRecord } from "../../server/launchRecordBinding.ts";
import { deleteRecord, keptSession } from "../../server/launchRecordStore.ts";
import { machineDashboardPath } from "../../server/machineHome.ts";
import { source } from "../support/doneCaptureCase.ts";
import { aDoneCaptureCase } from "../support/doneCaptureCaseBuilder.ts";
import {
  dashboardOrigin,
  dashboardReporting,
} from "../support/publisherDashboardOrigin.ts";

const day = 86_400_000;
const expired = (launchRetentionDays + 1) * day;

test("a bound launch's retained record records and replays the comparison prepared before its attempt expired", async () => {
  const branch = "claude/retained-landing";
  const identity = "SEED-413#retained-landing";
  const {
    checkout,
    worktrees,
    records: { "retained-session": launch },
    work: { retained: revision },
  } = await aDoneCaptureCase()
    .withOrigin()
    .withWorkspace(branch)
    .withIsolatedLaunch("retained-session", { launched: 0 }, branch, (record) =>
      record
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
  const settledAt = launch.launchedAt;
  const attempt = makeMe.anAcceptedAttempt
    .reportingFor(launch)
    .landingIn(authority)
    .published(base, identity)
    .settledAt(settledAt)
    .please();
  await keepAttempt(attempt);
  await bindRecord(source, launch);
  const landing = makeMe.aLandingSubmission
    .forLaunch({ reference: attempt.id, identity })
    .comparing({ base, revision })
    .please();
  const kept = () => keptSession(source, launch.session);
  expect((await kept())?.landingReporting).toMatchObject({
    authority,
    settledAt,
  });

  const settled = new Date(settledAt);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(settled.getTime() + day);
  const prepared = await handleLanding(landing, dashboardOrigin, "prepare");
  expect(prepared).toMatchObject({ state: "prepared", base, revision });
  const pinned = `refs/open-dough/one-shot/${attempt.id}/${landing.delivery}`;
  const pins = [
    { ref: `${pinned}/base`, objectId: base },
    { ref: `${pinned}/revision`, objectId: revision },
  ];
  expect(await heldLandingPins(repository)).toEqual(pins);

  vi.setSystemTime(settled.getTime() + expired);
  await replaceAttempts((stored) => stored);
  expect((await keptAttempts())?.map(({ id }) => id)).not.toContain(attempt.id);
  const attemptsFile = machineDashboardPath("launch-attempts.json");
  const attemptsBefore = readFileSync(attemptsFile, "utf8");

  await git(workspace, "push", "--quiet", "origin", "HEAD:refs/heads/main");
  const recorded = await handleLanding(landing, dashboardOrigin, "record");
  expect(recorded).toEqual({ ...prepared, state: "recorded" });
  const accepted = (await kept())?.landing;
  expect(accepted).toEqual({
    ...authority,
    workspace: undefined,
    branch: undefined,
    reference: attempt.id,
    delivery: landing.delivery,
    base,
    revision,
    receipt: prepared.receipt,
    receivedAt: prepared.receivedAt,
  });
  expect((await kept())?.landingReporting?.preparations).toEqual([accepted]);

  expect(await handleLanding(landing, dashboardOrigin, "record")).toEqual(
    recorded,
  );
  if (!("origin" in checkout)) throw new Error("Missing the declared origin.");
  expect(await revParse(checkout.origin, "refs/heads/main")).toBe(revision);
  expect(await heldLandingPins(repository)).toEqual(pins);
  expect(readFileSync(attemptsFile, "utf8")).toBe(attemptsBefore);
});

test("a retained record refuses another story, a changed workspace or branch, and its deletion, without recreating the record", async () => {
  const branch = "claude/session";
  const identity = "SEED-A#a";
  const settledAt = new Date().toISOString();
  const {
    checkout: { base },
    worktrees,
    records: { "retained-session": retainedLaunch },
    work: { retained: revision },
  } = await aDoneCaptureCase()
    .withOrigin()
    .withWorkspace(branch)
    .withIsolatedLaunch(
      "retained-session",
      { launched: 0 },
      branch,
      (launch, { checkout, worktrees }) => {
        const workspace = worktrees[branch];
        if (workspace === undefined)
          throw new Error("Missing the retained worktree.");
        return launch
          .adHoc({ title: "Session", storyIdentity: identity })
          .reportingThrough(dashboardReporting)
          .withLandingReporting({
            origin: dashboardOrigin,
            authority: makeMe.aLandingAuthority
              .ofRepository(checkout.gitDirectory)
              .inWorktree({ workspace, branch })
              .forStory(identity)
              .please(),
            preparations: [],
            settledAt,
          })
          .launchedAt(settledAt);
      },
    )
    .withWork(
      (at) => makeMe.aCheckoutWork.committing("retained", { at: at(0) }),
      { in: branch },
    )
    .kept()
    .please();
  const workspace = worktrees[branch];
  const landing = makeMe.aLandingSubmission
    .forLaunch({ reference: dashboardReporting.reference, identity })
    .comparing({ base, revision })
    .please();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse(settledAt) + expired);
  const host = retainedLaunch.session;
  const record = await keptSession(source, host);
  if (record?.establishedSession === undefined)
    throw new Error("Expected the retained record.");
  const unauthorized =
    "This is not the established launch's authorized landing.";
  const retained = record.landingReporting;
  if (retained === undefined) throw new Error("Expected retained reporting.");
  const changed = (change: Partial<typeof record>) => ({
    ...machineLandingStores,
    keptRecords: () => Promise.resolve([{ ...record, ...change }]),
  });
  const established = record.establishedSession;
  const moved = (change: Partial<typeof established>) =>
    changed({ establishedSession: { ...established, ...change } });
  const withdrawn = changed({
    landingReporting: { ...retained, deletedAt: settledAt },
  });
  for (const [report, stores, message] of [
    [{ ...landing, identity: "SEED-1#a" }, machineLandingStores, unauthorized],
    [landing, moved({ workspace: `${workspace}-other` }), unauthorized],
    [landing, moved({ branch: "other-branch" }), unauthorized],
    [landing, withdrawn, "The reporting session was deleted."],
  ] as const)
    await expect(
      handleLanding(report, dashboardOrigin, "prepare", stores),
    ).rejects.toMatchObject({ status: 409, message });
  expect(await keptSession(source, host)).toEqual(record);
  expect(await heldLandingPins(retained.authority.repository)).toEqual([]);

  expect(await deleteRecord(source, host)).toBe(true);
  await expect(
    handleLanding(landing, dashboardOrigin, "prepare"),
  ).rejects.toMatchObject({
    status: 404,
    message: "This dashboard accepted no such reporting launch.",
  });
  expect(await keptSession(source, host)).toBeUndefined();
});
