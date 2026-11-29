// A settled launch's landing capture is refused before any prepare, and after
// the launch is deleted while its attempt is still kept, through both the
// typed record and the installed reporting retry. Another launch's landing
// stays as it was and no record is recreated.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, expect, onTestFinished, test, vi } from "vitest";
import { handleLanding } from "../../server/launchLandingReporting.ts";
import { heldLandingPins } from "../../server/launchLandingGit.ts";
import { keptAttempts } from "../../server/launchAttemptStore.ts";
import { deleteRecord } from "../../server/launchRecordDeletion.ts";
import { keptRecords, keptSession } from "../../server/launchRecordStore.ts";
import { git } from "../../test-support/support/launchLanding.ts";
import { reportInstalled } from "../support/installedReporting.ts";
import { dashboardOrigin } from "../support/publisherDashboardOrigin.ts";
import {
  laterReference,
  laterSessionId,
  prepareRetainedOrigin,
  recordLaterLaunch,
  settleRetainedLaunch,
  source,
} from "./retainedLandingExpiryLaunch.ts";

const deleted = "The reporting session was deleted.";
const installedScript = path.resolve(
  import.meta.dirname,
  "../../../.claude/skills/dough-execute-plan/scripts/dashboard-completion.mjs",
);

const checkout = (workspace: string) => ({
  head: git(workspace, "rev-parse", "HEAD"),
  status: git(workspace, "status", "--porcelain"),
  refs: git(workspace, "for-each-ref"),
});

beforeAll(prepareRetainedOrigin);

afterEach(() => {
  vi.unstubAllEnvs();
});

test("a record before any prepare is refused and leaves the launch, attempt and checkout unchanged", async () => {
  const { workspace, attempt, host, landing } = await settleRetainedLaunch();
  const before = checkout(workspace);

  await expect(
    handleLanding(landing, dashboardOrigin, "record"),
  ).rejects.toMatchObject({
    status: 409,
    message:
      "This comparison was not retained for this launch before publication.",
  });

  expect((await keptSession(source.id, host))?.landing).toBeUndefined();
  const kept = (await keptAttempts())?.find(({ id }) => id === attempt.id);
  expect(kept).toBeDefined();
  expect(kept?.landingPreparations).toBeUndefined();
  expect(checkout(workspace)).toEqual(before);
});

test("a deleted launch's capture is refused typed and through the installed retry, leaving another launch's landing intact", async () => {
  const launch = await settleRetainedLaunch();
  const { workspace, attempt, host, landing } = launch;
  const authority = attempt.landingRepository;
  if (authority === undefined)
    throw new Error("Expected the retained authority.");
  const prepared = await handleLanding(landing, dashboardOrigin, "prepare");
  git(workspace, "push", "--quiet", "origin", "HEAD:refs/heads/main");
  expect(await handleLanding(landing, dashboardOrigin, "record")).toEqual({
    ...prepared,
    state: "recorded",
  });

  const laterRecorded = await recordLaterLaunch(launch);

  const laterPins = { reference: laterReference };
  const laterPinsBefore = await heldLandingPins(
    authority.repository,
    laterPins,
  );

  expect(await deleteRecord(source.id, host)).toBe(true);
  expect(await keptSession(source.id, host)).toBeUndefined();
  expect(
    (await keptAttempts())?.find(({ id }) => id === attempt.id),
  ).toBeDefined();
  const remaining = await keptRecords(source.id);
  expect(remaining).toHaveLength(1);
  expect(remaining[0]?.session.sessionId).toBe(laterSessionId);
  expect(remaining[0]?.landing?.receipt).toBe(laterRecorded.receipt);

  await expect(
    handleLanding(landing, dashboardOrigin, "record"),
  ).rejects.toMatchObject({ status: 409, message: deleted });

  const retained = mkdtempSync(path.join(tmpdir(), "deleted-landing-"));
  onTestFinished(() => {
    rmSync(retained, { recursive: true, force: true });
  });
  const pending = path.join(retained, "landing.json");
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

  expect(await keptRecords(source.id)).toEqual(remaining);
  expect(await heldLandingPins(authority.repository, laterPins)).toEqual(
    laterPinsBefore,
  );
});
