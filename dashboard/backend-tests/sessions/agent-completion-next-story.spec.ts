// A completed report may name the story to continue with next: the receipt is
// answered as before, and the attempt's and the bound record's completion keep
// the named story. The reporting script under Distribution/src runs in process
// in place of the installed copy; its one request reaches production
// completion admission and delivery over a private machine home.
import { randomUUID } from "node:crypto";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { submissionSchema } from "../../server/completionAdmission.ts";
import { keptAttempts } from "../../server/launchAttemptStore.ts";
import { keptSession } from "../../server/launchRecordStore.ts";
import { completionReceiptSchema } from "../../src/completionReport.ts";
import {
  keptReportingLaunch,
  reportingHome,
  reportInstalled,
} from "../support/installedReporting.ts";

const origin = "http://127.0.0.1:4173";
const nextStory = "SEED-366#continue-a-ready-split-story-automatically";
const distributedScript = fileURLToPath(
  new URL(
    "../../../Distribution/src/skills/dough-execute-plan/scripts/dashboard-completion.mjs",
    import.meta.url,
  ),
);

async function keptLaunch() {
  const { workspace } = reportingHome("dough-completion-next-story");
  const instruction = "Complete the first split story.";
  const accepted = makeMe.anAcceptedAttempt
    .adHoc({ host: "codex", instruction })
    .reportingTo(origin)
    .withId(randomUUID())
    .please();
  const { record, script, argv } = await keptReportingLaunch(
    workspace,
    accepted,
    (reporting) =>
      makeMe.aLaunchRecord
        .adHoc({ instruction, title: instruction })
        .inCodexSession({ sessionId: "next-story-session" })
        .reportingThrough(reporting)
        .please(),
  );
  copyFileSync(distributedScript, script);
  const run = (more: string[]) =>
    reportInstalled(script, more, { reported: vi.fn() });
  return {
    report: async (...more: string[]) =>
      completionReceiptSchema.parse(await run([...argv, ...more])),
    retry: (pending: string) => run(["--retry", pending]),
    pending: (delivery: string | undefined) =>
      path.join(path.dirname(script), `completion-${delivery}.json`),
    attemptCompletion: async () =>
      (await keptAttempts())?.find((entry) => entry.id === accepted.id)
        ?.completion,
    recordCompletion: async () =>
      (await keptSession("open-dough", record.session))?.completion,
    machine: workspace,
  };
}

async function reportedNamingNextStory() {
  const launch = await keptLaunch();
  const receipt = await launch.report(
    "--outcome",
    "completed",
    "--next-story",
    nextStory,
  );
  return { launch, receipt, pending: launch.pending(receipt.delivery) };
}

test("a completed report keeps its named next story", async () => {
  const { launch, receipt } = await reportedNamingNextStory();
  expect(receipt).toMatchObject({ outcome: "completed", nextStory });
  expect(await launch.attemptCompletion()).toMatchObject({ nextStory });
  expect(await launch.recordCompletion()).toMatchObject({
    receipt: receipt.receipt,
    nextStory,
  });
});

test("a retry of the retained report delivers the same next story", async () => {
  const { launch, receipt, pending } = await reportedNamingNextStory();
  expect(completionReceiptSchema.parse(await launch.retry(pending))).toEqual(
    receipt,
  );
});

test("a delivery cannot change its named next story", async () => {
  const { launch, pending } = await reportedNamingNextStory();
  const retained = JSON.parse(readFileSync(pending, "utf8")) as object;
  writeFileSync(
    pending,
    JSON.stringify({ ...retained, nextStory: "SEED-366#another-story" }),
  );
  await expect(launch.retry(pending)).rejects.toThrow(/next story/);
  expect(await launch.recordCompletion()).toMatchObject({ nextStory });
});

test("the reporting script refuses a next story on an unfinished report", async () => {
  const launch = await keptLaunch();
  const message = path.join(launch.machine, "unfinished.txt");
  writeFileSync(message, "Work unfinished: a decision is needed.");
  await expect(
    launch.report(
      "--outcome",
      "unfinished",
      "--message-file",
      message,
      "--next-story",
      nextStory,
    ),
  ).rejects.toThrow("Only a completed report names a next story.");
  expect(await launch.attemptCompletion()).toBeUndefined();
});

test("the dashboard refuses an unfinished submission naming a next story", () => {
  expect(
    submissionSchema.safeParse({
      source: "open-dough",
      host: "codex",
      reference: randomUUID(),
      outcome: "unfinished",
      message: "Work unfinished: a decision is needed.",
      nextStory,
    }).success,
  ).toBe(false);
});
