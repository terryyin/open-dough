import { createElement, useLayoutEffect } from "react";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type {
  AttemptObservation,
  MachineAnswer,
} from "../../src/agentLaunch.ts";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import type { RetainedAttemptRead } from "../../src/machineSessionsRevision.ts";
import type { OpenTerminal } from "../../src/pageSessions.ts";
import { StartSession } from "../../src/StartSession.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import {
  adHocLaunches,
  launchDialog,
  startSession,
} from "./ad-hoc-launch-page.ts";
import { useMountedLaunchAttempts } from "./mounted-launch-attempts.ts";

const project = makeMe.aPublishedSource.openDough.please();

async function start(
  running: AttemptObservation,
  readRetainedAttempt: MachineReadSource["readRetainedAttempt"],
  initial: MachineAnswer,
) {
  const source = {
    accept: vi.fn<LaunchAttemptSource["accept"]>().mockResolvedValue({
      kind: "accepted",
      attempt: running,
    }),
    waitForChange: () => Promise.resolve(undefined),
  };
  const presentTerminal = vi.fn<OpenTerminal>();
  const offers = adHocLaunches();
  function Launcher({
    machine,
    answeredAsk,
    onCommitted,
  }: {
    machine: MachineAnswer;
    answeredAsk: number;
    onCommitted?: () => void;
  }) {
    useLayoutEffect(() => {
      onCommitted?.();
    }, [onCommitted]);
    const attempts = useMountedLaunchAttempts(machine, source, answeredAsk, {
      readRetainedAttempt,
    });
    return createElement(StartSession, {
      project: project.label,
      sourceId: project.id,
      launches: { ...offers, ...attempts },
      presentTerminal,
    });
  }
  const { rerender } = await mountComponent(
    createElement(Launcher, { machine: initial, answeredAsk: 1 }),
  );
  const launcher = startSession(project.label);
  const form = launchDialog("Start a session in Open Dough in Claude Code");
  await launcher.click();
  await form.start.click();
  await expect.element(form.dialog).not.toBeInTheDocument();
  await expect.element(launcher).toBeDisabled();
  expect(source.accept).toHaveBeenCalledTimes(1);
  return {
    launcher,
    presentTerminal,
    answer(
      machine: MachineAnswer,
      answeredAsk: number,
      onCommitted?: () => void,
    ) {
      rerender(
        createElement(Launcher, {
          machine,
          answeredAsk,
          ...(onCommitted === undefined ? {} : { onCommitted }),
        }),
      );
    },
  };
}

const accepted = () => makeMe.anAcceptedAttempt.adHoc();
const running = makeMe.anAttemptObservation
  .of(accepted().please())
  .owned(true)
  .running(true)
  .please();
const record = makeMe.aLaunchRecord
  .adHoc({ title: "The retained launch" })
  .inClaudeSession({ sessionId: "retained-attempt-session" })
  .please();
const delivered = makeMe.anAttemptObservation
  .of(
    accepted()
      .launched(record.session)
      .settledAt("2026-11-25T09:00:00Z")
      .please(),
  )
  .owned(false)
  .running(false)
  .please();
const explanation = "The native launcher refused this start.";
const failed = makeMe.anAttemptObservation
  .of(
    accepted()
      .ended({ kind: "failed", reason: "start-refused", explanation })
      .please(),
  )
  .owned(false)
  .running(false)
  .please();

function holdRetainedAttempt() {
  let answer!: (value: RetainedAttemptRead) => void;
  const promise = new Promise<RetainedAttemptRead>((resolve) => {
    answer = resolve;
  });
  return { promise, answer };
}

test("only a later omission reads the accepted ID and retries at the next answered overview", async () => {
  const unavailable = holdRetainedAttempt();
  const ready = holdRetainedAttempt();
  const read = vi
    .fn<MachineReadSource["readRetainedAttempt"]>()
    .mockReturnValueOnce(unavailable.promise)
    .mockReturnValueOnce(ready.promise);
  const initial = makeMe.aMachineAnswer.please();
  const omitted = makeMe.aMachineAnswer.observingOpen(record).please();
  const shown = await start(running, read, initial);
  expect(read).not.toHaveBeenCalled();
  expect(shown.presentTerminal).not.toHaveBeenCalled();

  shown.answer(omitted, 2);
  await expect
    .poll(() => read.mock.calls.map(([id]) => id))
    .toEqual([running.id]);
  unavailable.answer({ kind: "unreadable" });
  await unavailable.promise;
  shown.answer(omitted, 2);
  await expect.element(shown.launcher).toBeDisabled();
  expect(read).toHaveBeenCalledTimes(1);

  shown.answer(omitted, 3);
  await expect
    .poll(() => read.mock.calls.map(([id]) => id))
    .toEqual([running.id, running.id]);
  shown.answer(omitted, 4);
  await expect.element(shown.launcher).toBeDisabled();
  expect(read).toHaveBeenCalledTimes(2);
  expect(shown.presentTerminal).not.toHaveBeenCalled();

  ready.answer({ kind: "found", attempt: delivered });
  await expect.poll(() => shown.presentTerminal.mock.calls).toHaveLength(1);
  expect(shown.presentTerminal.mock.lastCall?.[0].record.session).toEqual(
    record.session,
  );
  await expect.element(shown.launcher).toBeEnabled();
  shown.answer(omitted, 5);
  expect(read).toHaveBeenCalledTimes(2);
  expect(shown.presentTerminal).toHaveBeenCalledTimes(1);
});

test("a newer overview's launch problem supersedes a held retained reply", async () => {
  const held = holdRetainedAttempt();
  const read = vi
    .fn<MachineReadSource["readRetainedAttempt"]>()
    .mockReturnValue(held.promise);
  const omitted = makeMe.aMachineAnswer.observingOpen(record).please();
  const shown = await start(running, read, omitted);
  shown.answer(omitted, 2);
  await expect
    .poll(() => read.mock.calls.map(([id]) => id))
    .toEqual([running.id]);

  const newer = makeMe.aMachineAnswer
    .answeringAttempts(failed)
    .observingOpen(record)
    .please();
  shown.answer(newer, 3);
  await expect
    .element(shown.launcher)
    .toHaveAccessibleDescription(`Launch failed: ${explanation}`);
  expect(read.mock.lastCall?.[1].aborted).toBe(true);

  held.answer({ kind: "found", attempt: delivered });
  await held.promise;
  shown.answer(omitted, 4);
  await expect
    .element(shown.launcher)
    .toHaveAccessibleDescription(`Launch failed: ${explanation}`);
  expect(shown.presentTerminal).not.toHaveBeenCalled();
  expect(read).toHaveBeenCalledTimes(1);
});

test("a retained attempt's recorded failure is shown beside its Start action", async () => {
  const read = vi
    .fn<MachineReadSource["readRetainedAttempt"]>()
    .mockResolvedValue({ kind: "found", attempt: failed });
  const omitted = makeMe.aMachineAnswer.please();
  const shown = await start(running, read, omitted);
  shown.answer(omitted, 2);

  await expect
    .element(shown.launcher)
    .toHaveAccessibleDescription(`Launch failed: ${explanation}`);
  await expect.element(shown.launcher).toBeEnabled();
  expect(read.mock.calls.map(([id]) => id)).toEqual([running.id]);
  expect(shown.presentTerminal).not.toHaveBeenCalled();
});

test("a newer overview does not repeat a retained read whose launched answer is awaiting presentation", async () => {
  const ready = holdRetainedAttempt();
  const read = vi
    .fn<MachineReadSource["readRetainedAttempt"]>()
    .mockReturnValue(ready.promise);
  const omitted = makeMe.aMachineAnswer.observingOpen(record).please();
  const shown = await start(running, read, omitted);

  shown.answer(omitted, 2);
  await expect.poll(() => read).toHaveBeenCalledTimes(1);
  // The newer overview commits while this retained response lands.
  // It can run its passive effects before the retained result is presented.
  shown.answer(omitted, 3, () => {
    ready.answer({ kind: "found", attempt: delivered });
  });

  // The launcher re-enables as the launched answer renders; its terminal is
  // presented by the effect that follows that render.
  await expect.poll(() => shown.presentTerminal.mock.calls).toHaveLength(1);
  await expect.element(shown.launcher).toBeEnabled();
  expect(shown.presentTerminal).toHaveBeenCalledTimes(1);
  expect(read.mock.calls.map(([id]) => id)).toEqual([running.id]);
});
