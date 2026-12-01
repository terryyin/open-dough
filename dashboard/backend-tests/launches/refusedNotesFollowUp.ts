// A refused story follow-up that kept its notes, for the acceptance cases
// that resume it. The cases themselves state what the retry sends.
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { onTestFinished } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  acceptLaunchRequest,
  continueKeptAttempt,
} from "../../server/agentLaunchAccept.ts";
import { admittedLaunchRequest } from "../../server/agentLaunchAdmission.ts";
import { withFollowUpContext } from "../../server/followUpAdmission.ts";
import { recordedRequest } from "../../server/hostLaunch.ts";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import {
  keepAttempt,
  keptAttempts,
  replaceAttempts,
} from "../../server/launchAttemptStore.ts";
import { replaceRecords } from "../../server/launchRecordDocument.ts";
import { pendingInputOf } from "../../server/launchRecordStore.ts";
import {
  appendConfiguredProject,
  mountProjectConfiguration,
  removeConfiguredProject,
} from "../../server/projectConfiguration.ts";
import { StartProgress } from "../../server/startProgress.ts";
import { unattachedInput } from "../../server/unattachedInput.ts";
import type {
  AgentLaunchRequest,
  RecordedLaunchRequest,
} from "../../src/agentLaunch.ts";
import type { DoneStory } from "../../src/doneRecord.ts";

export const story: Pick<DoneStory, "identity" | "title" | "completedAt"> =
  makeMe.aDoneRecord
    .completed({
      identity: "SEED-269#recover-terminal-insert",
      title: "Recover dictation and Paste in the embedded terminal",
      completedAt: "2026-11-08T09:05:00.000Z",
    })
    .please();
export const note = makeMe.aStoryNote
  .withText("Paste still drops the last line on iPad.")
  .please();
const revision = "a".repeat(40);
const policy = { workspace: "isolated", landing: "review" } as const;

export async function arrangeRefusedFollowUp(instruction: string) {
  const directory = mkdtempSync(path.join(tmpdir(), "kept-follow-up-notes-"));
  const project = makeMe.aConfiguredProject
    .with({
      id: "story-notes-retry",
      label: "Story Notes retry",
      repository: "terryyin/story-notes-retry",
      localPath: directory,
    })
    .please();
  const owner = new LaunchAttemptOwner();
  const refresh = new ProjectRefresh();
  const unmount = mountProjectConfiguration("development");
  const withoutFixture = <T>(kept: Record<string, T>) =>
    Object.fromEntries(
      Object.entries(kept).filter(([id]) => id !== project.id),
    );
  onTestFinished(async () => {
    owner.close();
    await owner.drain();
    await refresh.close();
    try {
      await replaceAttempts(withoutFixture);
      await replaceRecords(withoutFixture);
      removeConfiguredProject(project.id);
    } finally {
      unmount();
      rmSync(directory, { recursive: true, force: true });
    }
  });
  appendConfiguredProject(project);

  const notesFile = path.join(directory, "story-notes.json");
  const notes = makeMe.aStoredStoryNotesDocument
    .withNotes(project.id, story.identity, [note])
    .please();
  writeFileSync(notesFile, JSON.stringify(notes));
  const followUpInput = {
    notesFile,
    publishedCardStory: () =>
      Promise.resolve({ ...story, status: "done" as const }),
    admitFile: () => Promise.reject(new Error("no file admission")),
    followUpStorySessions: () => Promise.resolve([]),
    pendingInputOf,
    keptSession: () => Promise.resolve(undefined),
    requirePublishedFollowUpSessionStory: () => Promise.resolve(),
  };
  const start = (attach: boolean) => {
    const followUp = makeMe.aFollowUp.ofStory(story, revision);
    if (attach) {
      followUp.attachingNotes();
    }
    return admittedLaunchRequest(
      makeMe.aLaunchRequest
        .adHoc({ source: project.id, instruction, followUp: followUp.please() })
        .withPolicy(policy)
        .please(),
    );
  };
  const attach = start(true);
  const admitted = await withFollowUpContext(attach, project, followUpInput);
  const acceptedAt = new Date();
  const refused = makeMe.anAcceptedAttempt
    .requesting(admitted)
    .acceptedAt(acceptedAt.toISOString())
    .ended({
      kind: "failed",
      reason: "refused",
      explanation: "The first input was not accepted.",
      sessionStartKept: true,
    })
    .settledAt(acceptedAt.toISOString())
    .please();
  await keepAttempt(refused);

  const recorded = recordedRequest(admitted, acceptedAt);
  const native = {
    ...makeMe.aLaunchRecord
      .adHoc({ title: recorded.title, source: project.id })
      .inIsolatedWorkspace({ workspace: directory, branch: "follow-up" })
      .withFirstInput({ state: "uncertain" })
      .please(),
    request: recorded,
  };
  await replaceRecords((kept) => ({ ...kept, [project.id]: [native] }));

  const progress = new StartProgress();
  const received: {
    id: string;
    request: RecordedLaunchRequest;
    input: string | undefined;
  }[] = [];
  const run: AttemptRun = ({ attempt, request: receiving }) => {
    const request = recordedRequest(receiving, new Date(attempt.acceptedAt));
    received.push({
      id: attempt.id,
      request,
      input: unattachedInput(request, undefined),
    });
    return Promise.resolve({
      kind: "launched",
      record: {
        ...makeMe.aLaunchRecord
          .adHoc({ title: request.title, source: project.id })
          .inClaudeSession({ sessionId: attempt.id })
          .please(),
        request,
        sessionState: makeMe.aSessionState.loaded("working").please(),
      },
    });
  };
  const launch = async (request: AgentLaunchRequest) => {
    const accepted = await acceptLaunchRequest(
      owner,
      project,
      request,
      run,
      (id) => continueKeptAttempt(owner, project, id, progress, run, refresh),
      refresh,
      undefined,
      undefined,
      followUpInput,
    );
    await owner.drain();
    if (accepted.kind !== "accepted") {
      throw new Error(
        `Expected launch acceptance: ${JSON.stringify(accepted)}`,
      );
    }
    return accepted.attempt;
  };
  const attempts = async () =>
    (await keptAttempts())?.filter(
      ({ request }) => request.source === project.id,
    );

  return {
    attach,
    launch,
    notesFile,
    attempts,
    project,
    received,
    refused,
    start,
  };
}
