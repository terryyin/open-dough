// An execution launch on Cursor establishes its start before the session,
// over the page, the real installed execution-start, and a bare origin
// (../../dashboard/test-support/support/startOrigin.ts). The dashboard chooses
// the session id and starts cursor-agent with --session-id and --cwd. Claude's
// start spec and Codex's start spec stay the proofs of those hosts.

import { execFileSync } from "node:child_process";
import { keptLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import path from "node:path";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import {
  entryShowing,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import type { LaunchRecord } from "../../dashboard/src/launchRecord.ts";
import { hostName } from "../../dashboard/src/sessionCapabilities.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import { expectCurrentTakenTerminalOffered } from "../../dashboard/test-support/currentTakenTerminal.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";
import { cursorInitialPromptArgs } from "../../dashboard/server/hosts/cursor/command.ts";

const omitted = ["--model", "-w", "--worktree", "--trust", "--force", "--yolo"];

function recordsIn(stored: string | null): LaunchRecord[] {
  if (stored === null) return [];
  const document = JSON.parse(stored) as Record<string, LaunchRecord[]>;
  return document["open-dough"] ?? [];
}

test("a queued story starts Cursor execution in the dashboard workspace and the card shows that session", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  const original = (await origin.originGit("rev-parse", "main")).trim();
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  const queued = parts(page).backlog.getByRole("article", {
    name: "Story A",
    exact: true,
  });
  const launch = await pressStoryStart(queued, "execution");
  await launch.chooseHost("cursor");
  await launch.showsName(`Start execution in ${hostName("cursor")}`);
  await expect(launch.model).toHaveValue("");
  await launch.fillDraft("Implement the selected slice.");
  await launch.start();

  const entry = page.getByRole("article", {
    name: "Execution session",
    exact: true,
  });
  await expect
    .poll(() => cursor.attaches().length, { timeout: launchWaitMs })
    .toBeGreaterThan(0);
  const client = cursor.attaches()[0];
  if (client === undefined) {
    throw new Error("Cursor did not start a terminal client.");
  }
  const sessionId = client.sessionId;
  await expect(entryShowing(entry, sessionId)).toHaveCount(1, {
    timeout: launchWaitMs,
  });
  await expectCurrentTakenTerminalOffered(entry);

  expect(cursor.calls().map((call) => call.args)).toEqual([]);
  expect(client.executable.endsWith(`${path.sep}cursor-agent`)).toBe(true);
  const [keptDuringPrompt] = recordsIn(client.stored);
  expect(keptDuringPrompt?.session).toMatchObject({
    host: "cursor",
    sessionId,
  });
  expect(keptDuringPrompt?.firstInput?.state).toBe("uncertain");

  const [record] = keptLaunchRecords(dashboard);
  if (record && !("session" in record))
    throw new Error("Expected a kept launch");
  const prompt = client.args.at(-1) ?? "";
  const workspace = path.join(origin.project, ".worktrees", "story-a");
  expect(client.stdinTTY).toBe(true);
  expect(client.stdoutTTY).toBe(true);
  expect(cursor.input(client.pid)).toBe("");
  expect(client.args).toEqual([
    "--session-id",
    sessionId,
    "--cwd",
    workspace,
    ...cursorInitialPromptArgs(prompt),
  ]);
  expect(record?.session).toMatchObject({
    host: "cursor",
    sessionId,
    continuation: {
      workspace,
      args: ["cursor-agent", "--cwd", workspace, "--resume", sessionId],
    },
  });
  for (const flag of omitted) {
    expect(client.args).not.toContain(flag);
    expect(
      record?.session.host === "cursor" && record.session.location !== "cloud"
        ? record.session.continuation.args
        : [],
    ).not.toContain(flag);
  }
  expect(record?.request).not.toHaveProperty("model");
  await expect
    .poll(
      () => {
        const [current] = keptLaunchRecords(dashboard);
        return current !== undefined && "session" in current
          ? current.firstInput?.state
          : undefined;
      },
      { timeout: launchWaitMs },
    )
    .toBe("confirmed");
  const [confirmed] = keptLaunchRecords(dashboard);
  expect(
    confirmed !== undefined && "session" in confirmed
      ? confirmed.firstInput
      : undefined,
  ).toMatchObject({
    state: "confirmed",
    instruction: prompt,
  });
  expect(keptDuringPrompt?.firstInput?.instruction).toBe(prompt);
  expect(prompt.split("\n\n")[0]).toBe(`/dough-execute-plan ${queuedIdentity}`);
  const lines = prompt.split("\n");
  const revision = (await origin.originGit("rev-parse", "main")).trim();
  expect(revision).not.toBe(original);
  expect(lines).toEqual(
    expect.arrayContaining([
      "Established start:",
      `- identity: ${queuedIdentity}`,
      `- workspace: ${workspace}`,
      "- branch: cursor/story-a",
      "- mode: story-branch",
      "- remote: origin",
      "- target: main",
      `- publishedSha: ${revision}`,
    ]),
  );
  expect(record?.start).toMatchObject({
    identity: queuedIdentity,
    workspace,
    branch: "cursor/story-a",
    mode: "story-branch",
    remote: "origin",
    target: "main",
    publishedSha: revision,
  });
  const [profile] = await origin.takenProfiles();
  expect(profile).toMatchObject({
    identity: queuedIdentity,
    host: "cursor",
    mode: "story-branch",
    branch: "cursor/story-a",
  });
  expect(profile).not.toHaveProperty("model");
  expect(
    execFileSync("git", ["branch", "--show-current"], {
      cwd: workspace,
      encoding: "utf8",
    }).trim(),
  ).toBe("cursor/story-a");
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
});
