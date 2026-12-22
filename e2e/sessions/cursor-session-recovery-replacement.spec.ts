// Recover replaces a cannot-load chat on the same launch: the dashboard
// chooses a new id, the continuation targets the replacement, and completion
// binds only to that recorded session.
import { cursorCannotLoadChat } from "../../dashboard/src/cursorCannotLoad.ts";
import { cursorInitialPromptArgs } from "../../dashboard/server/hosts/cursor/command.ts";
import type { LaunchRecord } from "../../dashboard/src/launchRecord.ts";
import { recordsOf } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { expectNormalizedReading } from "../../dashboard/test-support/support/cursorSessionReading.ts";
import {
  endHeldClient,
  keptRecords,
  startCursorExecution,
} from "../../dashboard/test-support/support/cursorSessionRecovery.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { postCompletion } from "../../dashboard/test-support/support/completionRecovery.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";

test("cannot-load resume replaces the chat on the same launch", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  await startCursorExecution(page, origin, cursor, dashboard.home);
  const [before] = (await recordsOf(dashboard, "open-dough")) as LaunchRecord[];
  expect(before?.firstInput?.state).toBe("confirmed");
  if (before?.session.host !== "cursor" || before.session.location === "cloud")
    throw new Error("Missing Cursor.");
  const oldId = before.session.sessionId;
  const originalPrompt = "Implement the selected slice.";
  await endHeldClient(page, cursor, dashboard.home);
  cursor.setAttachMode("cannot-load");
  await page.reload();
  const entry = sessionEntriesIn(parts(page).taken);
  const recoverResponse = page.waitForResponse((response) =>
    response.url().includes("/__agent-launch/recover"),
  );
  await entry.getByRole("button", { name: "Recover" }).click();
  const recover = await recoverResponse;
  const recoverBody = (await recover.json()) as {
    kind: string;
    explanation?: string;
    record?: { session?: { host?: string; sessionId?: string } };
  };
  const replacementId = recoverBody.record?.session?.sessionId;
  expect(
    {
      status: recover.status(),
      kind: recoverBody.kind,
      explanation: recoverBody.explanation,
      host: recoverBody.record?.session?.host,
      sessionId: replacementId,
      createCalls: cursor
        .calls()
        .filter((call) => call.args.includes("create-chat"))
        .map((call) => call.args),
      attachIds: cursor.attaches().map((attach) => attach.sessionId),
    },
    "recover response",
  ).toMatchObject({
    status: 200,
    kind: "recovered",
    host: "cursor",
    createCalls: [],
  });
  if (replacementId === undefined) {
    throw new Error("Recover did not record a replacement session.");
  }
  expect(replacementId).not.toBe(oldId);
  await expectNormalizedReading(entry, "Awaiting first instruction", false);
  await expect
    .poll(() =>
      cursor.attaches().some((attach) => attach.sessionId === replacementId),
    )
    .toBe(true);
  expect(
    cursor.calls().filter((call) => call.args.includes("create-chat")),
  ).toEqual([]);
  const [after] = keptRecords(dashboard.home);
  if (after?.session.host !== "cursor" || after.session.location === "cloud")
    throw new Error("Missing Cursor.");
  expect(after.session.sessionId).toBe(replacementId);
  expect(after.session.continuation.args).toEqual([
    expect.any(String),
    "--cwd",
    before.session.continuation.workspace,
    "--resume",
    replacementId,
  ]);
  const resumed = cursor.attaches().at(-1);
  expect(resumed?.sessionId).toBe(replacementId);
  const prompt = resumed?.args.at(-1) ?? "";
  expect(resumed?.args).toEqual([
    "--session-id",
    replacementId,
    "--cwd",
    before.session.continuation.workspace,
    ...cursorInitialPromptArgs(prompt),
  ]);
  expect(cursor.input(resumed?.pid ?? 0)).toBe("");
  expect(prompt).toContain(originalPrompt);
  expect(prompt).toContain("Continue the recorded Execution");
  expect(prompt).toContain(`Identity: ${queuedIdentity}.`);
  expect(prompt).not.toContain(cursorCannotLoadChat);
  const reference = after.request.reporting?.reference;
  if (reference === undefined) throw new Error("Missing reporting reference.");
  const post = (session: string) =>
    postCompletion(
      dashboard.origin,
      makeMe.aCompletionSubmission
        .reportingFor({ host: "cursor", reference })
        .fromSession(session)
        .withOutcome("unfinished")
        .saying("Replacement completion check.")
        .please(),
    );
  expect((await post(replacementId)).status).toBe(200);
  expect((await post(oldId)).status).toBe(409);
  expect((await post(oldId)).body).toContain(
    "The report does not name this launch's recorded session.",
  );
});
