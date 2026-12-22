import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { z } from "zod";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  hostedOutcomeBranch,
  hostedOutcomeMarker,
  hostedOutcomeMarkerPath,
  hostedOutcomeReceiptPath,
} from "../../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs";
import { hostedOutcomeReferenceOf } from "../../src/hostSession.ts";
import { launchRecordSchema } from "../../src/launchRecord.ts";
import { captureDashboardHistory } from "../../server/dashboardHistoryBackup.ts";
import { settleHostedOutcomes } from "../../server/hostedOutcomeObservation.ts";
import {
  launchHistoryDirectoryName,
  launchRecordsDocumentName,
} from "../../server/launchRecordPaths.ts";
import {
  bindRecord,
  keptRecords,
  keptRecordsByProject,
} from "../../server/launchRecordStore.ts";
import {
  machineDashboardDirectory,
  machineDocumentAt,
} from "../../server/machineHome.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { routeOriginThroughHome } from "../../test-support/support/fixtureOriginRoute.ts";
import {
  changeKeptSessionsBesideServer,
  forgetLaunchSession,
  keepMoreLaunchRecordsBesideServer,
} from "../../test-support/support/launchStore.ts";
import { keepMachineDocument } from "../../test-support/support/machineDocument.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";
import { privateHome } from "../support/codexObservationFixture.ts";

const source = makeMe.aPublishedSource.openDough.please();
const story = {
  source: source.id,
  identity: "SEED-339#cloud-launch",
  title: "Find the cloud launch",
};

function cloudLaunch(sessionId: string, reference?: string, age = 120_000) {
  return makeMe.aLaunchRecord
    .refining(story)
    .inCodexSession({
      sessionId,
      location: "cloud",
      ...(reference !== undefined && { hostedOutcomeReference: reference }),
    })
    .launchedAt(new Date(Date.now() - age).toISOString())
    .withFirstInput({ state: "confirmed" });
}

// The predecessor's schema silently discarded the newer fields when its
// store rewrote every record. Keep the rest of the original launch intact.
function rewriteWithOlderDashboard(home: string) {
  return changeKeptSessionsBesideServer(
    home,
    (record) => {
      const session = { ...record.session };
      if (session.host === "codex") delete session.hostedOutcomeReference;
      const previousShape = { ...record, session };
      delete previousShape.hostedOutcome;
      return previousShape;
    },
    source.id,
  );
}

test("older Dashboard rewrites preserve the saved cloud binding and first accepted outcome", async () => {
  const reference = randomUUID();
  const launch = cloudLaunch("cloud-thread", reference).please();
  const receipt = makeMe.aHostedOutcomeReceipt
    .with({
      version: 1,
      project: source.repository,
      story: story.identity,
      workflow: "refinement",
      launch: reference,
      outcome: "failed",
      observedAt: new Date(Date.now() - 60_000).toISOString(),
    })
    .please();
  const acceptedOutcome = {
    outcome: "failed",
    observedAt: receipt.observedAt,
  };
  const { home } = await opened(
    makeMe.aRepository
      .withRevision("trunk", { backlog: {} })
      .withRevision("finished", {
        files: {
          [hostedOutcomeMarkerPath]: hostedOutcomeMarker(source.repository),
          [hostedOutcomeReceiptPath(reference)]: JSON.stringify(receipt),
        },
      })
      .withBranch(source.ref, "trunk")
      .withBranch(hostedOutcomeBranch, "finished")
      .please(),
    source,
  );
  const savedLaunch = async () => {
    const stored = (await keptRecordsByProject()).get(source.id)?.[0];
    if (stored === undefined) throw new Error("Cloud launch was not retained.");
    return stored;
  };
  const refresh = new ProjectRefresh({ reuseMs: () => 0 });
  onTestFinished(() => refresh.close());

  await bindRecord(source.id, launch);
  await rewriteWithOlderDashboard(home);
  expect(hostedOutcomeReferenceOf((await savedLaunch()).session)).toBe(
    reference,
  );

  await settleHostedOutcomes([source], await keptRecordsByProject(), refresh);
  expect((await savedLaunch()).hostedOutcome).toEqual(acceptedOutcome);

  await rewriteWithOlderDashboard(home);
  const directory = machineDashboardDirectory(home);
  await mkdir(path.join(directory, launchHistoryDirectoryName));
  const history = await captureDashboardHistory(directory);
  const archived = history.get(launchRecordsDocumentName);
  if (archived === undefined)
    throw new Error("Backup omitted the launch records.");
  const archivedLaunch = z
    .record(z.string(), z.array(launchRecordSchema))
    .parse(JSON.parse(archived.toString("utf8")))[source.id]?.[0];
  if (archivedLaunch === undefined)
    throw new Error("Backup omitted the cloud launch.");
  expect(archivedLaunch.hostedOutcome).toEqual(acceptedOutcome);
  expect(hostedOutcomeReferenceOf(archivedLaunch.session)).toBe(reference);

  // A fresh process with an unavailable origin still reads durable proof.
  routeOriginThroughHome(home, home, source.repository);
  const restarted = execFileSync(
    process.execPath,
    [
      "--experimental-transform-types",
      "--input-type=module",
      "-e",
      `
        import { keptRecordsByProject } from "./dashboard/server/launchRecordStore.ts";
        import { settleHostedOutcomes } from "./dashboard/server/hostedOutcomeObservation.ts";
        import { ProjectRefresh } from "./dashboard/server/projectRefresh.ts";
        const [home, serializedSource] = process.argv.slice(1);
        const source = JSON.parse(serializedSource);
        const refresh = new ProjectRefresh({ reuseMs: () => 0 });
        await settleHostedOutcomes([source], await keptRecordsByProject(home), refresh);
        await refresh.close();
        const record = (await keptRecordsByProject(home)).get(source.id)?.[0];
        console.log(JSON.stringify(record?.hostedOutcome ?? null));
      `,
      home,
      JSON.stringify(source),
    ],
    { cwd: new URL("../../../", import.meta.url), encoding: "utf8" },
  );
  expect(JSON.parse(restarted)).toEqual(acceptedOutcome);
});

test("hosted evidence from a removed launch cannot bind a later launch on the same thread", async () => {
  const home = privateHome();
  const original = cloudLaunch("reused-thread", randomUUID())
    .withHostedOutcome({
      outcome: "failed",
      observedAt: new Date(Date.now() - 60_000).toISOString(),
    })
    .please();
  const replacement = cloudLaunch("reused-thread", undefined, 30_000).please();
  await bindRecord(source.id, original);
  await forgetLaunchSession(home, original.session.sessionId, source.id);
  await keepMoreLaunchRecordsBesideServer(home, [replacement], source.id);

  const record = (await keptRecords(source.id))[0];
  if (record === undefined) throw new Error("Replacement was not retained.");
  expect(hostedOutcomeReferenceOf(record.session)).toBeUndefined();
  expect(record.hostedOutcome).toBeUndefined();
});

test("a damaged companion is rebuilt from readable launch evidence during the next write", async () => {
  const home = privateHome();
  const reference = randomUUID();
  const launch = cloudLaunch("retained-thread", reference).please();
  const unrelated = makeMe.aLaunchRecord
    .refining(story)
    .inCodexSession({ sessionId: "unrelated-local-thread" })
    .please();
  await bindRecord(source.id, launch);
  const file = machineDocumentAt("agent-hosted-outcomes.json", home);
  const invalid = { launch: false };
  await keepMachineDocument(file, invalid);

  await bindRecord(source.id, unrelated);
  await rewriteWithOlderDashboard(home);
  const kept = await keptRecords(source.id);
  const record = kept.find(
    ({ session }) => session.sessionId === launch.session.sessionId,
  );
  if (record === undefined) throw new Error("Cloud launch was not retained.");
  expect(hostedOutcomeReferenceOf(record.session)).toBe(reference);
  expect(JSON.parse(readFileSync(`${file}.unreadable`, "utf8"))).toEqual(
    invalid,
  );
});
