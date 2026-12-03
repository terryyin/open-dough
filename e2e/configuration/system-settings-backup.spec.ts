import { execFile } from "node:child_process";
import { mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { readConfiguredUsageProjects } from "../../dashboard/server/configuredProjectDocument.ts";
import { appendLaunchHistory } from "../../dashboard/server/launchHistory.ts";
import { machineDashboardDirectory } from "../../dashboard/server/machineHome.ts";
import type { ConfiguredProject } from "../../dashboard/server/projectConfiguration.ts";
import {
  retainedLaunchEnds,
  retainedUsageTasks,
} from "../../dashboard/server/retainedUsageTasks.ts";
import {
  readUsageHistory,
  taskUsage,
  usageHistoryFile,
  writeUsageHistory,
} from "../../dashboard/server/usageHistory.ts";
import { dashboardBackupSetting } from "../../dashboard/src/dashboardBackupSetting.ts";
import { visitDashboardBackupSettings } from "../../dashboard/test-support/dashboardPage.ts";
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import { projectConfigurationFile } from "../../dashboard/test-support/support/projectConfiguration.ts";
import { systemSettingsMachine } from "../../dashboard/test-support/support/systemSettingsMachine.ts";

const run = promisify(execFile);
const restore = fileURLToPath(
  new URL("../../scripts/restore-dashboard.mjs", import.meta.url),
);
const policyFile = "backup-settings.json";
let fixture: ReturnType<typeof systemSettingsMachine>;
test.beforeEach(() => {
  fixture = systemSettingsMachine();
});
test.afterEach(() => fixture.close());

async function saveProject(home: string, project: ConfiguredProject) {
  const projectFile = projectConfigurationFile(home, "production");
  await mkdir(path.dirname(projectFile), { recursive: true });
  await writeFile(projectFile, JSON.stringify([project]));
}

async function saveMeasuredLaunch(
  home: string,
  project: string,
  daysAgo: number,
  output: number,
) {
  const doneAt = new Date(
    Date.now() - daysAgo * 24 * 60 * 60 * 1000,
  ).toISOString();
  const launch = makeMe.aLaunchRecord
    .executing({
      identity: "SEED-1#completed",
      title: "Completed launch",
    })
    .inCodexSession({ sessionId: "older-launch" })
    .launchedAt(doneAt)
    .completedWith({ receivedAt: doneAt })
    .markedDoneAt(doneAt)
    .please();
  await appendLaunchHistory(
    [{ project, record: launch, leftAt: doneAt, reason: "aged-out" }],
    home,
  );
  const [task] = await retainedUsageTasks(home);
  if (!task) throw new Error("Expected the saved launch.");
  const observation = makeMe.aUsageObservation
    .with({
      sessionId: task.sessionId,
      responseId: "measured-response",
      at: doneAt,
      tokens: { output },
    })
    .please();
  const association = makeMe.aUsageAssociation
    .with({ observation, task })
    .please();
  await writeUsageHistory(
    { tasks: [task], observations: [observation], associations: [association] },
    usageHistoryFile(home),
  );
  return { task, doneAt };
}

async function readBackupPolicy(home: string) {
  const stored = await readFile(
    path.join(machineDashboardDirectory(home), policyFile),
    "utf8",
  );
  return dashboardBackupSetting.parse(JSON.parse(stored));
}

test("backs up from System settings and recovers the saved projects, launch outcome and measured usage offline", async ({
  page,
}) => {
  const destination =
    await test.step("Given a private backup folder exists", async () => {
      const folder = path.join(fixture.machine, "private-backups");
      await mkdir(folder, { mode: 0o700 });
      return folder;
    });
  const project =
    await test.step("And the dashboard has a saved project", async () => {
      const project = makeMe.aConfiguredProject
        .with({
          id: "recovered",
          label: "Recovered project",
          repository: "owner/recovered",
          localPath: fixture.machine,
        })
        .please();
      await saveProject(fixture.home, project);
      return project;
    });
  const { task, doneAt } =
    await test.step("And the project has an older completed launch with measured usage", () =>
      saveMeasuredLaunch(fixture.home, project.id, 31, 48));
  const server = await test.step("And the dashboard is running", () =>
    fixture.start("preview"));
  const settings = await test.step("When I open System settings", () =>
    visitDashboardBackupSettings(page, server.baseURL));
  const saved = await test.step("And I save the backup destination", () =>
    settings.saveDestination(destination));
  const result = await test.step("And I back up now", () => saved.backUpNow());
  const archive =
    await test.step("Then Settings shows a verified backup path", () =>
      result.latestVerifiedPath());
  const sourcePolicy =
    await test.step("And Settings saved the chosen destination", async () => {
      const policy = await readBackupPolicy(fixture.home);
      expect(policy.destination).toBe(await realpath(destination));
      return policy;
    });
  await test.step("And the saved destination holds the verified backup", () => {
    expect(path.dirname(archive)).toBe(sourcePolicy.destination);
    expect(sourcePolicy.latest?.path).toBe(archive);
  });
  await test.step("And the backup inventory includes project and usage records", () => {
    expect(sourcePolicy.latest?.contents).toContain("projects-production.json");
    expect(sourcePolicy.latest?.contents).toContain(
      "launch-history/usage.json",
    );
  });
  await test.step("And the backup excludes the destination settings", async () => {
    expect(sourcePolicy.latest?.contents).not.toContain(policyFile);
    await expect(stat(path.join(archive, policyFile))).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  await test.step("When I stop the dashboard", () => fixture.stop(server));
  const recoveredHome =
    await test.step("And I restore the backup into a clean home", async () => {
      const home = path.join(fixture.machine, "restored-home");
      await run(process.execPath, [restore, archive], {
        env: { ...process.env, HOME: home },
      });
      return home;
    });
  await test.step("Then the recovered dashboard data has the saved project", () => {
    expect(readConfiguredUsageProjects(recoveredHome)).toEqual([project]);
  });
  await test.step("And the recovered data has the reported launch outcome", async () => {
    expect(
      (await retainedLaunchEnds(recoveredHome)).get(task.id),
    ).toMatchObject({
      doneAt,
      outcome: { kind: "reported-complete", at: doneAt },
    });
  });
  await test.step("And the recovered data has the measured usage without native session files", async () => {
    const usage = await readUsageHistory(usageHistoryFile(recoveredHome));
    expect(taskUsage(usage, task.id)).toMatchObject({
      requests: 1,
      tokens: { output: 48 },
    });
    await expect(
      stat(path.join(recoveredHome, ".codex")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });
  await test.step("And the recovered dashboard has no backup destination settings", async () => {
    await expect(
      stat(path.join(machineDashboardDirectory(recoveredHome), policyFile)),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });
});
