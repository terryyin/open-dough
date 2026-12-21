import { expectAdHocReportingInput } from "../../dashboard/test-support/support/reportingInputAssertions.ts";
import { cursorInitialPromptArgs } from "../../dashboard/server/hosts/cursor/command.ts";
// Cursor opens in the borrowed checkout after the origin accepts its Taken
// story. The dashboard chooses the session id. An instruction starts
// cursor-agent with --session-id and --cwd; a blank start keeps that id and
// the page resumes it with --cwd and --resume. A blank launch with a chosen
// model is refused before either effect. The fixture paints a working turn,
// so the client is still running when the page opens the terminal, however
// long that opening takes; an idle screen would be hung up after its settle
// period and replaced. The server starts as a deployment's does, and its
// Cursor runner and the kept client run without its start-up additions
// (../../dashboard/test-support/support/launchEnvironment.ts).

import { realpathSync } from "node:fs";
import path from "node:path";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import {
  entryShowing,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  openProjectLaunch,
  startSession,
  startedSession,
} from "../../dashboard/test-support/startSessionPage.ts";
import type { LaunchRecord } from "../../dashboard/src/launchRecord.ts";
import { hostName } from "../../dashboard/src/sessionCapabilities.ts";
import {
  deploymentCursorTest as test,
  expect,
  keptRecord,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { runnerEnvironment } from "../../dashboard/test-support/support/cursorRunnerJourney.ts";
import { fakeCursorHost } from "../../dashboard/test-support/support/fakeCursor.ts";
import { developerShellViolations } from "../../dashboard/test-support/support/launchEnvironment.ts";
import { expectCurrentTakenTerminalOffered } from "../../dashboard/test-support/currentTakenTerminal.ts";

const omitted = ["--model", "-w", "--worktree", "--trust", "--force", "--yolo"];

function recordsIn(stored: string | null): LaunchRecord[] {
  if (stored === null) return [];
  const document = JSON.parse(stored) as Record<string, LaunchRecord[]>;
  return document["open-dough"] ?? [];
}

for (const text of ["", "why is the CI slow?"]) {
  test(`Cursor Start session ${JSON.stringify(text)} creates one Cursor chat with no invented skill line`, async ({
    page,
    dashboard,
    origin,
    cursor,
  }) => {
    const blank = text.trim() === "";
    await publishCommittedOrigin(page, {
      repoDir: origin.origin,
      revision: origin.revision("base"),
      repository: "terryyin/open-dough",
      follows: true,
    });
    await page.goto("/");
    const launch = await openProjectLaunch(page, "Open Dough", "cursor");
    await launch.showsName(
      `Start a session in Open Dough in ${hostName("cursor")}`,
    );
    await expect(launch.model).toHaveValue("");
    if (!blank) await launch.fillDraft(text);
    await launch.start();

    const recent = await startedSession(page);
    const record = keptRecord(dashboard.home);
    if (
      record.session.host !== "cursor" ||
      record.session.location === "cloud"
    ) {
      throw new Error("The recorded session is not Cursor.");
    }
    const sessionId = record.session.sessionId;
    await expect(entryShowing(recent, sessionId)).toHaveCount(1);
    await expectCurrentTakenTerminalOffered(recent);

    expect(record.request).toMatchObject({
      workflow: "ad-hoc",
      host: "cursor",
    });
    expect(record.session).toMatchObject({
      host: "cursor",
      sessionId,
      continuation: {
        workspace: origin.project,
        args: ["cursor-agent", "--cwd", origin.project, "--resume", sessionId],
      },
    });
    for (const flag of omitted) {
      expect(record.session.continuation.args).not.toContain(flag);
    }

    expect(cursor.calls()).toEqual([]);
    await expect.poll(() => cursor.attaches()).toHaveLength(1);
    const client = cursor.attaches()[0];
    if (client === undefined) {
      throw new Error("Cursor did not start a terminal client.");
    }
    expect(client.executable.endsWith(`${path.sep}cursor-agent`)).toBe(true);
    expect(client.sessionId).toBe(sessionId);
    const prompt = client.args.at(-1) ?? "";
    expect(client.args).toEqual(
      blank
        ? ["--cwd", origin.project, "--resume", sessionId]
        : [
            "--session-id",
            sessionId,
            "--cwd",
            origin.project,
            ...cursorInitialPromptArgs(prompt),
          ],
    );
    expect(client.cwd).toBe(realpathSync(origin.project));
    expect(developerShellViolations(client.env, fakeCursorHost)).toEqual([]);
    expect(
      developerShellViolations(
        runnerEnvironment(dashboard.home),
        fakeCursorHost,
      ),
    ).toEqual([]);
    for (const flag of omitted) expect(client.args).not.toContain(flag);
    if (blank) {
      expect(cursor.input(client.pid)).toBe("");
      expect(record.firstInput).toEqual({
        state: "not-requested",
        intent: "blank",
      });
    } else {
      expect(cursor.input(client.pid)).toBe("");
      expectAdHocReportingInput(prompt, text, record.request, dashboard);
      expect(prompt.split("\n\n")[0]).toBe(text);
      expect(prompt.split("\n\n")[0]).not.toContain("dough-");
      expect(prompt).not.toContain("Established ");
      const [during] = recordsIn(client.stored);
      expect(during?.session).toMatchObject({
        host: "cursor",
        sessionId,
      });
      expect(during?.firstInput).toMatchObject({
        state: "uncertain",
        instruction: prompt,
      });
      expect(during?.request).not.toHaveProperty("identity");
      // Acceptance is saved after the launch returns, so read it again.
      await expect
        .poll(() => keptRecord(dashboard.home).firstInput)
        .toEqual({
          state: "confirmed",
          instruction: prompt,
        });
    }

    expect(cursor.calls()).toHaveLength(0);
    expect(dashboard.claudeLaunchCalls()).toEqual([]);
  });
}

test("a blank Cursor Start session with a chosen model is refused before a client starts and story admission", async ({
  page,
  origin,
  cursor,
}) => {
  const trunk = (await origin.originGit("rev-parse", "main")).trim();
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  const launch = await openProjectLaunch(page, "Open Dough", "cursor");
  await launch.chooseModel("gpt-5.2");
  await expect(launch.draft).toHaveValue("");
  await launch.start();

  await launch.expectHidden();
  await expect(parts(page).dashboardLaunchProblem).toHaveText(
    "Launch failed: GraphBuild applies a chosen model or reasoning effort with the first instruction. Add an instruction, or use your GraphBuild setting. Nothing was launched.",
  );
  await expect(startSession(page, "Open Dough")).toBeEnabled();
  await expect(parts(page).recentlyDone.getByRole("article")).toHaveCount(0);
  expect(cursor.calls()).toEqual([]);
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(trunk);
});
