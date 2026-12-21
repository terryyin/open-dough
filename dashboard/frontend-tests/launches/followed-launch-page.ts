// A project's Start session whose accepted launch the page follows through
// the machine answers a case supplies, mounted over the page's launch
// attempts. The launch is already started and accepted once this answers.
import { createElement, useLayoutEffect } from "react";
import { expect, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type {
  AttemptObservation,
  MachineAnswer,
} from "../../src/agentLaunch.ts";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import type { OpenTerminal } from "../../src/pageSessions.ts";
import type { PageSessionHistory } from "../../src/sessionHistoryNeeds.ts";
import { StartSession } from "../../src/StartSession.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import {
  adHocLaunches,
  launchDialog,
  startSession,
} from "./ad-hoc-launch-page.ts";
import { useMountedLaunchAttempts } from "./mounted-launch-attempts.ts";

export const project = makeMe.aPublishedSource.openDough.please();

export async function startFollowedLaunch(
  running: AttemptObservation,
  readRetainedAttempt: MachineReadSource["readRetainedAttempt"],
  initial: MachineAnswer,
  history?: Pick<PageSessionHistory, "state">,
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
      ...(history === undefined ? {} : { history }),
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
