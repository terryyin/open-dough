// An accepted queued Claude Code execution held at its launch, run through
// production `attemptRun` and the real Claude Code host over the synthetic
// `claude`, with the installed reporting script run in process. Each spec
// calls `heldClaudeCompletion()` once at top level to register its fixture.
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeAll, beforeEach, expect, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { NativeDoneMarks, type DoneLaunches } from "../../server/doneMarks.ts";
import { settleAttempt } from "../../server/launchAttemptSettlement.ts";
import { keepAttempt, keptAttempts } from "../../server/launchAttemptStore.ts";
import { launchHost } from "../../server/launchHosts.ts";
import { bindRecord } from "../../server/launchRecordBinding.ts";
import { keptRecords, updateRecord } from "../../server/launchRecordStore.ts";
import { attemptRun } from "../../server/launchRun.ts";
import { machineFolder } from "../../server/localFolder.ts";
import { OwnedAttempts } from "../../server/ownedAttempts.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import { StartProgress } from "../../server/startProgress.ts";
import { completionReceiptSchema } from "../../src/completionReport.ts";
import type { LaunchAttemptRecord } from "../../src/launchOutcome.ts";
import {
  installFakeClaude,
  type FakeClaudeControls,
} from "../../test-support/support/fakeClaude.ts";
import {
  queuedIdentity,
  queuedTitle,
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { keepStartedOrigin } from "../../test-support/support/startOriginPreparation.ts";
import { reportInstalled, reportingInvocation } from "./installedReporting.ts";

export const source = makeMe.aPublishedSource.openDough.please();
export const reportingOrigin = "http://127.0.0.1:4173";
const repository = queuedReadyRepository().please();

export interface HeldLaunch {
  readonly attempt: LaunchAttemptRecord;
  readonly settled: Promise<void>;
  readonly instruction: string;
  readonly kept: () => Promise<LaunchAttemptRecord | undefined>;
  // Lets a launch held with `holdSettlement` settle after its binding.
  readonly releaseSettlement: () => void;
}

const unobserved: DoneLaunches = {
  stateOf: (...[, record]) =>
    Promise.resolve({ ...record, sessionState: { kind: "unknown" } }),
};

export function heldClaudeCompletion() {
  // The developer's Done on a host that stops without renaming.
  const doneStop = vi.fn(() => Promise.resolve());
  let origin: StartOrigin;
  let claude: FakeClaudeControls;
  let unmount: () => void;
  let marks: NativeDoneMarks;
  let settling: Promise<unknown> | undefined;
  let releaseSettlement = () => {};

  beforeAll(async () => {
    const initial = await startOrigin(repository);
    try {
      keepStartedOrigin("claude", repository, initial);
    } finally {
      initial.cleanup();
    }
  });

  beforeEach(async () => {
    origin = await startOrigin(repository);
    const native = installFakeClaude(
      origin.machine,
      { binDir: origin.machine, path: process.env["PATH"] ?? "" },
      {},
    );
    claude = native.controls;
    for (const [key, value] of Object.entries(native.env))
      vi.stubEnv(key, value);
    unmount = mountProjectConfiguration("production");
    doneStop.mockClear();
    marks = new NativeDoneMarks({
      terminals: {
        withAttachment: () =>
          Promise.reject(new Error("This proof attaches no terminal.")),
        endAttachments: () => undefined,
      },
      hostFor: () => ({ name: "Claude Code", doneStop }),
      reportingFolder: machineFolder,
    });
  });

  afterEach(async () => {
    claude.releaseHeldClaude();
    releaseSettlement();
    await settling;
    settling = undefined;
    unmount();
    vi.unstubAllEnvs();
    origin.cleanup();
  });

  // `holdSettlement` keeps the attempt unsettled after `attemptRun` binds it.
  async function heldLaunch({
    holdSettlement = false,
  } = {}): Promise<HeldLaunch> {
    const attempt = makeMe.anAcceptedAttempt
      .executing({ identity: queuedIdentity, title: queuedTitle })
      .withId(randomUUID())
      .acceptedAt(new Date().toISOString())
      .reportingTo(reportingOrigin)
      .please();
    await keepAttempt(attempt);
    claude.claudeScenario("held");
    const settlementHeld = holdSettlement
      ? new Promise<void>((resolve) => {
          releaseSettlement = resolve;
        })
      : undefined;
    const owned = new OwnedAttempts();
    const settled = settleAttempt(
      owned,
      owned.own(attempt.request, attempt),
      async (own, notes) => {
        const result = await attemptRun(source, own, {
          progress: new StartProgress(),
          doneMarks: { reported: vi.fn() },
          native: launchHost,
          command: makeMe.aStartCommand.please(),
          notes,
        });
        await settlementHeld;
        return result;
      },
    );
    settling = settled;
    // The private workspace runs real Git before `claude`; only the case's
    // default timeout bounds that wait.
    await expect
      .poll(() => claude.claudeLaunches(), { timeout: 5_000 })
      .toHaveLength(1);
    return {
      attempt,
      settled,
      instruction: claude.claudeLaunches()[0]?.instruction ?? "",
      kept: async () =>
        (await keptAttempts())?.find((entry) => entry.id === attempt.id),
      releaseSettlement: () => {
        releaseSettlement();
      },
    };
  }

  async function settle(launch: HeldLaunch) {
    claude.releaseHeldClaude();
    await launch.settled;
    return launch.kept();
  }

  // The installed script at the launch's reporting command reports. With no
  // message it is a quiet completion; a message makes it unfinished.
  function report(launch: HeldLaunch, message?: string) {
    const command = /^- reporting command: (.+)$/m.exec(
      launch.instruction,
    )?.[1];
    if (command === undefined) throw new Error("No reporting command");
    const { script, argv } = reportingInvocation(command);
    const file = path.join(origin.machine, "early.txt");
    if (message !== undefined) writeFileSync(file, message);
    const outcome =
      message === undefined
        ? ["--outcome", "completed"]
        : ["--outcome", "unfinished", "--message-file", file];
    return reportInstalled(script, [...argv, ...outcome], {
      reported: vi.fn(),
    });
  }

  // The report arrives before the native session is bound.
  async function reportEarly(launch: HeldLaunch, message?: string) {
    const receipt = completionReceiptSchema.parse(
      await report(launch, message),
    );
    expect(receipt.state).toBe("pending-native-session");
    expect(receipt).not.toHaveProperty("session");
    expect((await launch.kept())?.completion?.receipt).toBe(receipt.receipt);
    expect(await keptRecords("open-dough")).toEqual([]);
    return receipt.receipt;
  }

  async function expectBoundReceiptSurvives(
    launch: HeldLaunch,
    receipt: string,
  ) {
    const reference = launch.attempt.id;
    const [bound] = await keptRecords("open-dough");
    if (bound === undefined) throw new Error("No bound record");
    expect(bound.completion).toMatchObject({ receipt, reference });
    expect(bound.request.reporting?.reference).toBe(reference);
    expect(bound.session.host).toBe("claude");
    expect(bound.doneAt).toBeUndefined();
    expect(bound.doneProblem).toBeUndefined();

    // Later native writers carry a record from before the report.
    const stale = { ...bound, completion: undefined, doneAt: undefined };
    for (const write of [updateRecord, bindRecord]) {
      await write("open-dough", stale);
      const [current] = await keptRecords("open-dough");
      expect(current?.completion?.receipt).toBe(receipt);
      expect(current?.doneAt).toBeUndefined();
    }

    const done = await marks.markDone(
      source,
      bound,
      machineFolder(),
      unobserved,
    );
    expect(done.doneAt).toBeDefined();
    expect(doneStop).toHaveBeenCalledTimes(1);
    const [marked] = await keptRecords("open-dough");
    expect(marked?.completion?.receipt).toBe(receipt);
    expect((await launch.kept())?.completion?.receipt).toBe(receipt);
  }

  return {
    claude: () => claude,
    marks: () => marks,
    heldLaunch,
    settle,
    report,
    reportEarly,
    expectBoundReceiptSurvives,
  };
}
