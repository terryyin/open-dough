// An early report from an accepted queued Claude Code execution waits for its
// native session: the first input names the reporting command, and the
// reporting script's receipt binds when the launch settles normally and
// survives later native writers and Mark as done. The Recheck path after an
// uncertain settlement is proved in agent-completion-recheck-binding.spec.ts.
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { deliverCompletion } from "../../server/completionDelivery.ts";
import { bindRecord } from "../../server/launchRecordBinding.ts";
import { keptRecords } from "../../server/launchRecordStore.ts";
import {
  heldClaudeCompletion,
  reportingOrigin,
} from "../support/heldClaudeCompletion.ts";

const { claude, heldLaunch, settle, reportEarly, expectBoundReceiptSurvives } =
  heldClaudeCompletion();

test("a held Claude Code execution's first input names its reporting command, and a report for a not-yet-known session is refused", async () => {
  const launch = await heldLaunch();
  expect(launch.instruction).toContain(
    `- launch reference: ${launch.attempt.id}`,
  );
  expect(launch.instruction).toMatch(/^- reporting command: /m);
  expect(claude().claudeLaunches()[0]?.name).toBe(
    "Open Dough · Execution · Prepare the queued start",
  );
  expect(claude().claudeLaunchCalls()[0]?.argv).not.toContain(
    "--permission-mode",
  );
  await expect(
    deliverCompletion(
      makeMe.aCompletionSubmission
        .reportingFor({ host: "claude", reference: launch.attempt.id })
        .fromSession("not-yet-known")
        .withOutcome("unfinished")
        .saying("No false session receipt")
        .please(),
      reportingOrigin,
      { reported: vi.fn() },
    ),
  ).rejects.toMatchObject({ status: 409 });
});

test("an early quiet completion binds when its launch settles and survives later native writers and Mark as done", async () => {
  const launch = await heldLaunch();
  const receipt = await reportEarly(launch);
  expect((await settle(launch))?.outcome?.kind).toBe("launched");
  await expectBoundReceiptSurvives(launch, receipt);
});

test("an early attention report binds when its launch settles and survives later native writers and Mark as done", async () => {
  const launch = await heldLaunch();
  const receipt = await reportEarly(launch, "A decision needs the maintainer.");
  expect((await settle(launch))?.outcome?.kind).toBe("launched");
  await expectBoundReceiptSurvives(launch, receipt);
});

test("binding preserves a legacy quiet receipt without closing an unbound session", async () => {
  const completion = makeMe.aCompletionReport.saying("").please();
  const record = makeMe.aLaunchRecord
    .adHoc({ instruction: "Legacy session", title: "Legacy session" })
    .inCodexSession({ sessionId: "legacy-session" })
    .please();
  await bindRecord("open-dough", { ...record, completion });
  const [bound] = await keptRecords("open-dough");
  expect(bound?.completion).toEqual(completion);
  expect(bound?.doneAt).toBeUndefined();
});
