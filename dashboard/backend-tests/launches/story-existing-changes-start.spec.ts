// A one-shot refinement in the execution checkout must confirm the changes
// currently there, before the installed preparation or native launch runs.
// The real admission boundary calls unconfirmedStart with the checkout and
// shared ProjectRefresh. The story dialog's confirmation handoff is observed
// by ../../frontend-tests/launches/story-card-launch-dialogs.spec.ts.

import { appendFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { AgentLaunches } from "../../server/agentLaunches.ts";
import { NativeDoneMarks } from "../../server/doneMarks.ts";
import { keptRecords } from "../../server/launchRecordStore.ts";
import { keptStarts } from "../../server/launchCatalog.ts";
import { machineFolder } from "../../server/localFolder.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import {
  changedPaths,
  checkoutState,
  dirty,
} from "../../test-support/support/executionCheckoutChanges.ts";
import { installFakeClaude } from "../../test-support/support/fakeClaude.ts";
import { oneShot } from "../../test-support/support/oneShotLaunch.ts";
import {
  originState,
  queuedIdentity,
  queuedTitle,
  startOrigin,
} from "../../test-support/support/startOrigin.ts";

test("one-shot refinement waits for review of the current fingerprint before starting in the dirty checkout", async () => {
  const source = makeMe.aPublishedSource.openDough.please();
  const origin = await startOrigin(queuedReadyRepository().please());
  const native = installFakeClaude(
    origin.machine,
    { binDir: origin.machine, path: process.env["PATH"] ?? "" },
    {},
  );
  for (const [key, value] of Object.entries(native.env)) vi.stubEnv(key, value);
  const unmount = mountProjectConfiguration("production");
  const marks = new NativeDoneMarks({
    terminals: { withAttachment: vi.fn(), endAttachments: vi.fn() },
    hostFor: () => undefined,
    reportingFolder: machineFolder,
  });
  const refresh = new ProjectRefresh();
  const launches = new AgentLaunches(marks, refresh);
  onTestFinished(async () => {
    await launches.drain();
    launches.close();
    await marks.close();
    await refresh.close();
    unmount();
    vi.unstubAllEnvs();
    origin.cleanup();
  });

  dirty(origin.project);
  const published = await originState(origin);
  const initial = checkoutState(origin.project);
  const policy = oneShot("default-checkout", "review");
  const request = makeMe.aLaunchRequest
    .refining({ identity: queuedIdentity, title: queuedTitle, host: "claude" })
    .withInstruction("Tidy the notes.")
    .withPolicy(policy)
    .please();

  const original = await launches.accept(source, request);
  expect(original).toMatchObject({
    kind: "existing-changes",
    count: 4,
    paths: changedPaths,
  });
  if (original.kind !== "existing-changes")
    throw new Error("Expected a warning before accepting refinement.");
  expect(native.controls.claudeLaunchCalls()).toEqual([]);
  expect((await launches.attempts()).attempts).toEqual([]);
  expect(await keptStarts()).toEqual([]);
  expect(checkoutState(origin.project)).toBe(initial);
  expect(await originState(origin)).toEqual(published);

  appendFileSync(path.join(origin.project, "notes/untracked.txt"), "more\n");
  const changed = checkoutState(origin.project);
  const confirmed = { ...request, existingChanges: original.fingerprint };
  const current = await launches.accept(source, confirmed);
  expect(current).toMatchObject({
    kind: "existing-changes",
    count: 4,
    paths: changedPaths,
  });
  if (current.kind !== "existing-changes")
    throw new Error("Expected a fresh warning after the changes changed.");
  expect(current.fingerprint).not.toBe(original.fingerprint);
  expect(native.controls.claudeLaunchCalls()).toEqual([]);
  expect((await launches.attempts()).attempts).toEqual([]);
  expect(await keptRecords(source.id)).toEqual([]);
  expect(await keptStarts()).toEqual([]);
  expect(await originState(origin)).toEqual(published);

  const accepted = await launches.accept(source, {
    ...request,
    existingChanges: current.fingerprint,
  });
  expect(accepted).toMatchObject({ kind: "accepted" });
  await launches.drain();
  expect(
    (await launches.attempts()).attempts.map(({ outcome }) => outcome?.kind),
  ).toEqual(["launched"]);
  const calls = native.controls.claudeLaunchCalls();
  expect(calls).toHaveLength(1);
  const [call] = calls;
  expect(call?.cwd).toBe(realpathSync(origin.project));
  expect(call?.argv.at(-1)?.split("\n\n")[0]).toBe(
    `/dough-story-refinement ${queuedIdentity} --one-shot --default-main`,
  );
  expect(call?.argv.at(-1)).toContain("- landing: review");
  expect(call?.argv.at(-1)?.split("\n\n").at(-1)).toBe(request.instruction);
  const [record] = await keptRecords(source.id);
  expect(record?.request).toMatchObject({
    policy,
    instruction: request.instruction,
  });
  expect(record?.request).not.toHaveProperty("existingChanges");
  expect(checkoutState(origin.project)).toBe(changed);
  expect(await originState(origin)).toEqual(published);
});
