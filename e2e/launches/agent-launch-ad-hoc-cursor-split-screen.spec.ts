// A new session's initial prompt is confirmed when a split screen finishes,
// without typing it. The working frame's content arrives before its end.
// The page shows the first input accepted from its first answer, and the
// kept record is confirmed when the launch returns.

import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import {
  openProjectLaunch,
  startedSession,
} from "../../dashboard/test-support/startSessionPage.ts";
import {
  expect,
  keptRecord,
  workingCursorTest,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { cursorInitialPromptArgs } from "../../dashboard/server/hosts/cursor/command.ts";

const test = workingCursorTest.extend({ cursorSplitPaintMs: 300 });

test("a split screen confirms the initial prompt without typing it", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  const launch = await openProjectLaunch(page, "Open Dough", "cursor");
  await launch.fillDraft("why is the CI slow?");
  await launch.start();

  const recent = await startedSession(page);
  await expect(recent).not.toContainText("First input acceptance uncertain");
  // Acceptance was kept before the launch returned, so one read shows it.
  const kept = keptRecord(dashboard.home).firstInput;
  expect(kept?.state).toBe("confirmed");
  const client = cursor.attaches()[0];
  if (client === undefined) {
    throw new Error("Cursor did not start a terminal client.");
  }
  const prompt = client.args.at(-1) ?? "";
  expect(cursor.input(client.pid)).toBe("");
  expect(client.args.slice(-3)).toEqual(cursorInitialPromptArgs(prompt));
  expect(prompt.split("\n\n")[0]).toBe("why is the CI slow?");
  expect(kept).toEqual({ state: "confirmed", instruction: prompt });
});
