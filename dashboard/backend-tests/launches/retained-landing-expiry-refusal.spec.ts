// Attempt loss inside the startup lifetime refuses without rewriting the record.
// Recording after normal expiry stays in ./retained-landing-after-expiry.spec.ts.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { LandingSubmission } from "../../server/launchLandingAdmission.ts";
import { handleLanding } from "../../server/launchLandingReporting.ts";
import {
  keepAttempt,
  keptAttempts,
  replaceAttempts,
} from "../../server/launchAttemptStore.ts";
import { machineDashboardPath } from "../../server/machineHome.ts";
import {
  dashboardOrigin,
  dashboardReporting,
} from "../support/publisherDashboardOrigin.ts";
import { source } from "../support/doneCaptureCase.ts";
import { aDoneCaptureCase } from "../support/doneCaptureCaseBuilder.ts";

const branch = "claude/retained-landing";
const identity = "SEED-413#retained-landing";
const unrelatedId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const absent = "This dashboard accepted no such reporting launch.";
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

test("missing or unreadable attempt data, or only an unrelated attempt, inside the attempt lifetime leaves the record unchanged and refuses", async () => {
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
  const prepared = await handleLanding(landing, dashboardOrigin, "prepare");
  expect(prepared).toMatchObject({ state: "prepared" });
  const records = readFileSync(recordsPath(), "utf8");
  const attempts = attemptsPath();
  const attemptsBytes = readFileSync(attempts, "utf8");
  rmSync(attempts);
  await recordRefused(landing, 404, absent);
  expect(existsSync(attempts)).toBe(false);
  expect(readFileSync(recordsPath(), "utf8")).toBe(records);
  writeFileSync(attempts, "unreadable attempts\n");
  await recordRefused(landing, 404, absent);
  expect(readFileSync(attempts, "utf8")).toBe("unreadable attempts\n");
  expect(readFileSync(recordsPath(), "utf8")).toBe(records);
  writeFileSync(attempts, attemptsBytes);
  await replaceAttempts((stored) => ({
    ...stored,
    [source]: (stored[source] ?? []).filter(
      (entry) => entry.id === unrelatedId,
    ),
  }));
  const onlyUnrelated = readFileSync(attempts, "utf8");
  await recordRefused(landing, 404, absent);
  expect(readFileSync(attempts, "utf8")).toBe(onlyUnrelated);
  expect(readFileSync(recordsPath(), "utf8")).toBe(records);
  expect((await keptAttempts())?.map(({ id }) => id)).toEqual([unrelatedId]);
});
