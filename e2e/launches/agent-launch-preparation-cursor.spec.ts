import { entryTerminalControl } from "../../dashboard/test-support/terminalScreenPage.ts";
import { expectReportingBlock } from "../../dashboard/test-support/support/reportingInputAssertions.ts";
import { keptLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
// A refinement launch on Cursor establishes its preparation before the
// session, over the page, the real installed preparation start, and a bare
// origin (../../dashboard/test-support/support/startOrigin.ts). The dashboard
// chooses the session id and starts cursor-agent with --session-id and --cwd.
// The published Preparing assignment, not the launch record, is what places
// the story. Claude's preparation specs and Codex's preparation spec stay the
// proofs of those hosts.

import { execFileSync } from "node:child_process";
import path from "node:path";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import {
  entryShowing,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";
import { cursorInitialPromptArgs } from "../../dashboard/server/hosts/cursor/command.ts";
import type { LaunchRecord } from "../../dashboard/src/launchRecord.ts";
import { hostName } from "../../dashboard/src/sessionCapabilities.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import { preparationAssignmentRef } from "../../Distribution/src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";

const omitted = ["--model", "-w", "--worktree", "--trust", "--force", "--yolo"];
const instruction = "Focus on the examples.";

function recordsIn(stored: string | null): LaunchRecord[] {
  if (stored === null) return [];
  const document = JSON.parse(stored) as Record<string, LaunchRecord[]>;
  return document["open-dough"] ?? [];
}

test("a queued story starts Cursor refinement and the published assignment is what shows it being prepared", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  const original = (await origin.originGit("rev-parse", "main")).trim();
  const commitsBefore = Number(
    (await origin.originGit("rev-list", "--count", "main")).trim(),
  );
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  const card = parts(page).backlog.getByRole("article", {
    name: "Story A",
    exact: true,
  });
  const launchDialog = await (
    await pressStoryStart(card, "refinement")
  ).chooseHost("cursor");
  await launchDialog.showsName(`Start refinement in ${hostName("cursor")}`);
  await expect(launchDialog.model).toHaveValue("");
  await (await launchDialog.fillDraft(instruction)).start();

  const entry = page.getByRole("article", {
    name: "Refinement session",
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
  await expect(await entryTerminalControl(entry)).toHaveCount(1);

  expect(cursor.calls().map((call) => call.args)).toEqual([]);
  expect(client.executable.endsWith(`${path.sep}cursor-agent`)).toBe(true);
  const workspace = path.join(origin.project, ".worktrees", "story-a");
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
  expect(record?.request).toMatchObject({
    workflow: "refinement",
    host: "cursor",
    identity: queuedIdentity,
  });
  expect(record?.firstInput).toMatchObject({
    state: "confirmed",
    instruction: prompt,
  });
  expect(keptDuringPrompt?.firstInput?.instruction).toBe(prompt);
  const [skill, block, reporting, developer, ...extra] = prompt.split("\n\n");
  expect(extra).toEqual([]);
  expectReportingBlock(reporting, record?.request, dashboard);
  expect(skill).toBe(`/dough-story-refinement ${queuedIdentity}`);
  expect(developer).toBe(instruction);
  expect(prompt).not.toContain("dough-execute-plan");
  expect(block?.match(/Established preparation:/g)).toHaveLength(1);
  const publishedSha = (await origin.originGit("rev-parse", "main")).trim();
  expect(publishedSha).not.toBe(original);
  const [profile] = await origin.takenProfiles();
  expect(profile).toMatchObject({
    identity: queuedIdentity,
    activity: "preparation",
    host: "cursor",
  });
  expect(profile).not.toHaveProperty("model");
  expect(profile).not.toHaveProperty("mode");
  expect(profile).not.toHaveProperty("branch");
  const agent = String(profile?.["agent"]);
  for (const line of [
    `- identity: ${queuedIdentity}`,
    `- workspace: ${workspace}`,
    "- branch: cursor/story-a",
    `- agent: ${agent}`,
    "- remote: origin",
    "- target: main",
    `- publishedSha: ${publishedSha}`,
    `- integration checkout: ${origin.project}`,
  ]) {
    expect(block).toContain(line);
  }
  expect(record).not.toHaveProperty("start");
  expect(record?.preparation).toEqual({
    identity: queuedIdentity,
    workspace,
    branch: "cursor/story-a",
    remote: "origin",
    target: "main",
    publishedSha,
    agent,
  });
  expect(
    execFileSync(
      "git",
      ["-C", workspace, "rev-parse", preparationAssignmentRef],
      { encoding: "utf8" },
    ).trim(),
  ).toBe(publishedSha);
  expect(
    Number((await origin.originGit("rev-list", "--count", "main")).trim()),
  ).toBe(commitsBefore + 1);
  expect(
    execFileSync("git", ["branch", "--show-current"], {
      cwd: workspace,
      encoding: "utf8",
    }).trim(),
  ).toBe("cursor/story-a");
  expect(dashboard.claudeLaunchCalls()).toEqual([]);

  await reloadUntilRead(page);
  const prepared = parts(page).backlog.getByRole("article", {
    name: "Story A",
    exact: true,
  });
  await expect(prepared).toBeVisible();
  await expect(
    parts(page).taken.getByRole("article", { name: "Story A", exact: true }),
  ).toHaveCount(0);
  await expect(credit(prepared).activity).toHaveText("Preparing");
  await expect(
    entryShowing(
      prepared.getByRole("article", { name: "Refinement session" }),
      sessionId,
    ),
  ).toHaveCount(1);
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(
    publishedSha,
  );
  expect(cursor.calls()).toHaveLength(0);
});
