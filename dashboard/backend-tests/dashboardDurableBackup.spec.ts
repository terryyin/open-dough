import { execFile } from "node:child_process";
import { lstat, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { repeatLedgerFacts } from "../../Distribution/tests/support/ciFollowUpLedgerFacts.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  automaticStartMessages,
  machineAutomaticStartMessagesFile,
  saveAutomaticStartMessages,
} from "../server/automaticStartMessages.ts";
import {
  readAutomaticStartSetting,
  saveAutomaticStartSetting,
} from "../server/automaticStartSetting.ts";
import {
  registerFollowUpReceipt,
  spendRepeat,
} from "../server/ciFollowUpAdmission.ts";
import { retainRepeatAssessment } from "../server/ciFollowUpRetention.ts";
import { followUpKey, readFollowUps } from "../server/ciFollowUpStore.ts";
import { createDashboardBackup } from "../server/dashboardBackup.ts";
import {
  readFeedbackMaintenance,
  saveFeedbackMaintenance,
} from "../server/feedbackMaintenance.ts";
import {
  keepLandedCiResolution,
  readLandedCiHistory,
} from "../server/landedCiHistoryStore.ts";
import { machineDashboardDirectory } from "../server/machineHome.ts";
import { openAICredentialFile } from "../server/openAICredential.ts";
import {
  mountProjectConfiguration,
  projectConfigurationFile,
} from "../server/projectConfiguration.ts";
import { ReviewStateChanges } from "../server/reviewStateChanges.ts";
import { machineStoryNotesFile, storyNotes } from "../server/storyNotes.ts";
import {
  changeReviewState,
  configuredReviewStates,
} from "../server/storyReviewStates.ts";
import {
  readTerminalTheme,
  saveTerminalTheme,
} from "../server/terminalTheme.ts";

const restoreCommand = fileURLToPath(
  new URL("../../scripts/restore-dashboard.mjs", import.meta.url),
);
const run = promisify(execFile);
const project = makeMe.aPublishedSource.openDough.please();
const identity = "SEED-1#recoverable-story";
let scratch: string;
let source: string;
let destination: string;
let recoveredHome: string;

beforeEach(async () => {
  scratch = await mkdtemp(path.join(tmpdir(), "dough-durable-backup-"));
  const home = path.join(scratch, "source");
  vi.stubEnv("HOME", home);
  source = machineDashboardDirectory(home);
  destination = path.join(scratch, "backups");
  recoveredHome = path.join(scratch, "recovered");
  await mkdir(source, { recursive: true });
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(scratch, { recursive: true, force: true });
});

async function backUpAndRecover() {
  const backup = await createDashboardBackup(destination, { source });
  await run(process.execPath, [restoreCommand, backup.path], {
    env: { ...process.env, HOME: recoveredHome },
  });
  vi.stubEnv("HOME", recoveredHome);
  return backup;
}

test("recovers saved preferences and historical automatic start messages", async () => {
  const { theme } = makeMe.aTerminalThemeSetting
    .with({ theme: "solarized-dark" })
    .please();
  const choice = makeMe.aFeedbackMaintenanceChoice
    .with({ host: "codex" })
    .please();
  const hold = makeMe.anAutomaticStartMessage
    .holding({ project: project.id, identity, title: "Recoverable story" })
    .alreadyRead()
    .please();
  saveTerminalTheme(theme);
  saveFeedbackMaintenance(choice);
  saveAutomaticStartSetting({ enabled: false });
  await saveAutomaticStartMessages(machineAutomaticStartMessagesFile(), [hold]);

  await backUpAndRecover();

  expect(readTerminalTheme()).toBe(theme);
  expect(readFeedbackMaintenance()).toEqual({ enabled: true, choice });
  expect(readAutomaticStartSetting()).toEqual({ enabled: false });
  expect(
    await automaticStartMessages(machineAutomaticStartMessagesFile()),
  ).toEqual({
    kind: "messages",
    messages: [hold],
  });
});

test("recovers a story's saved note and review mark", async () => {
  const note = makeMe.aStoryNote
    .withText("Recheck this decision after recovery.")
    .please();
  const saved = await storyNotes(machineStoryNotesFile(), project.id, {
    action: "add",
    identity,
    text: note.text,
  });
  const review = await changeReviewState(
    project.id,
    { identity, reviewed: true },
    new ReviewStateChanges(),
  );
  const configured = makeMe.aConfiguredProject
    .with({ ...project, localPath: scratch })
    .please();
  await writeFile(
    projectConfigurationFile("development"),
    JSON.stringify([configured]),
  );

  await backUpAndRecover();

  expect(await storyNotes(machineStoryNotesFile(), project.id)).toEqual(saved);
  const closeRecovered = mountProjectConfiguration("development");
  try {
    const { projects } = await configuredReviewStates(new ReviewStateChanges());
    expect(projects[project.id]?.stories[identity]).toEqual(
      review.stories[identity],
    );
  } finally {
    closeRecovered();
  }
});

test("recovers landed CI and spent requests while old unspent receipts cannot start a repeat", async () => {
  const { landing, request } = repeatLedgerFacts({
    repository: project.repository,
  });
  const spent = repeatLedgerFacts({
    run: 72,
    revision: "c".repeat(40),
    repository: project.repository,
    submission: { kind: "accepted" },
  });
  await registerFollowUpReceipt(project.id, landing);
  const key = followUpKey(project.id, landing);
  const assessment = {
    original: request.original,
    reference: request.reference,
    explanation: "The original build was measured before recovery.",
  };
  await retainRepeatAssessment(key, assessment, homedir());
  await registerFollowUpReceipt(project.id, spent.landing);
  expect(await spendRepeat(project.id, spent.landing, spent.request)).toBe(
    true,
  );
  const resolution = makeMe.aLandedCiResolution
    .measuring(request.original)
    .please();
  const history = await keepLandedCiResolution(project.id, landing, resolution);

  await backUpAndRecover();

  expect(await readLandedCiHistory(project.id)).toEqual(history);
  expect(await spendRepeat(project.id, landing, request)).toBe(false);
  const restored = await readFollowUps();
  expect(restored).toMatchObject({
    kind: "document",
    document: {
      landings: {
        [key]: { receipts: [landing.receipt], capture: landing, assessment },
        [followUpKey(project.id, spent.landing)]: { request: spent.request },
      },
    },
  });
});

test("keeps credentials, cached answers, operational files and backup policy out of recovery", async () => {
  const omitted = [
    path.relative(source, openAICredentialFile()),
    "retained-answers/fixture.json",
    "incidents/entries.jsonl",
    "ready-session-handoffs.json",
    "launch-attempts.json",
    "backup-settings.json",
  ];
  for (const relative of omitted) {
    const file = path.join(source, relative);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `sentinel for ${relative}`);
  }
  saveTerminalTheme("light");

  const backup = await backUpAndRecover();

  expect(backup.contents).toEqual(["terminal-theme.json"]);
  for (const relative of omitted) {
    await expect(lstat(path.join(backup.path, relative))).rejects.toMatchObject(
      { code: "ENOENT" },
    );
    await expect(
      lstat(path.join(machineDashboardDirectory(), relative)),
    ).rejects.toMatchObject({ code: "ENOENT" });
  }
});
