// A settled launch's landing capture is refused before any prepare, and after
// the launch is deleted while its attempt is still kept, through both the
// typed record and the installed reporting retry. Another launch's landing
// stays as it was and no record is recreated.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { handleLanding } from "../../server/launchLandingReporting.ts";
import { heldLandingPins } from "../../server/launchLandingGit.ts";
import { keepAttempt, keptAttempts } from "../../server/launchAttemptStore.ts";
import { deleteRecord } from "../../server/launchRecordDeletion.ts";
import { keptRecords, keptSession } from "../../server/launchRecordStore.ts";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { reportInstalled } from "../support/installedReporting.ts";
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

const deleted = "The reporting session was deleted.";
const installedScript = path.resolve(
  import.meta.dirname,
  "../../../.claude/skills/dough-execute-plan/scripts/dashboard-completion.mjs",
);

const checkoutSnapshot = async (workspace: string) => {
  const [{ stdout: head }, { stdout: status }, { stdout: refs }] =
    await Promise.all([
      git(workspace, "rev-parse", "HEAD"),
      git(workspace, "status", "--porcelain"),
      git(workspace, "for-each-ref"),
    ]);
  return { head, status, refs };
};

const retainedCase = () =>
  aDoneCaptureCase()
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
    );

test("a record before any prepare is refused and leaves the launch, attempt and checkout unchanged", async () => {
  const {
    checkout,
    worktrees,
    records: { "retained-session": record },
    work: { retained },
  } = await retainedCase().kept().please();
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
  const landing = makeMe.aLandingSubmission
    .forLaunch({ reference: attempt.id, identity })
    .comparing({ base, revision: retained })
    .please();
  const before = await checkoutSnapshot(workspace);

  await expect(
    handleLanding(landing, dashboardOrigin, "record"),
  ).rejects.toMatchObject({
    status: 409,
    message:
      "This comparison was not retained for this launch before publication.",
  });

  expect((await keptSession(source, record.session))?.landing).toBeUndefined();
  const kept = (await keptAttempts())?.find(({ id }) => id === attempt.id);
  expect(kept).toBeDefined();
  expect(kept?.landingPreparations).toBeUndefined();
  expect(await checkoutSnapshot(workspace)).toEqual(before);
});

test("a deleted launch's capture is refused typed and through the installed retry, leaving another launch's landing intact", async () => {
  const {
    checkout,
    worktrees,
    records: { "retained-session": record, "later-session": later },
    work: { retained },
    performWork,
  } = await retainedCase()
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
  const landing = makeMe.aLandingSubmission
    .forLaunch({ reference: attempt.id, identity })
    .comparing({ base, revision: retained })
    .please();
  const prepared = await handleLanding(landing, dashboardOrigin, "prepare");
  await git(workspace, "push", "--quiet", "origin", "HEAD:refs/heads/main");
  expect(await handleLanding(landing, dashboardOrigin, "record")).toEqual({
    ...prepared,
    state: "recorded",
  });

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

  const laterPins = { reference: laterLanding.reference };
  const laterPinsBefore = await heldLandingPins(
    authority.repository,
    laterPins,
  );

  expect(await deleteRecord(source, record.session)).toBe(true);
  expect(await keptSession(source, record.session)).toBeUndefined();
  expect(
    (await keptAttempts())?.find(({ id }) => id === attempt.id),
  ).toBeDefined();
  const remaining = await keptRecords(source);
  expect(remaining).toHaveLength(1);
  expect(remaining[0]?.session.sessionId).toBe(later.session.sessionId);
  expect(remaining[0]?.landing?.receipt).toBe(laterRecorded.receipt);

  await expect(
    handleLanding(landing, dashboardOrigin, "record"),
  ).rejects.toMatchObject({ status: 409, message: deleted });

  const retryDirectory = mkdtempSync(path.join(tmpdir(), "deleted-landing-"));
  onTestFinished(() => {
    rmSync(retryDirectory, { recursive: true, force: true });
  });
  const pending = path.join(retryDirectory, "landing.json");
  writeFileSync(
    pending,
    JSON.stringify({ ...landing, origin: dashboardOrigin }),
  );
  const retry = reportInstalled(
    installedScript,
    ["--operation", "landing", "--retry", pending],
    { reported: () => undefined },
  );
  await expect(retry).rejects.toThrow(
    /^The reporting session was deleted\.(\n|$)/,
  );

  expect(await keptRecords(source)).toEqual(remaining);
  expect(await heldLandingPins(authority.repository, laterPins)).toEqual(
    laterPinsBefore,
  );
});
