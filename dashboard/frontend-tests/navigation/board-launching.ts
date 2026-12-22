// A Board whose launches ask ACCEPT through the page's own launch path. Without
// it the Board keeps SESSIONS as supplied, which refuse a launch.
import { createElement, type ReactNode } from "react";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineSessions } from "../../src/agentLaunches.ts";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import { unanswered } from "../../test-support/support/waitUntil.ts";
import { useMountedLaunchAttempts } from "../launches/mounted-launch-attempts.ts";

const machine = makeMe.aMachineAnswer.please();

type Render = (launches: MachineSessions) => ReactNode;

function LaunchingBoard({
  accept,
  sessions,
  render,
}: {
  readonly accept: LaunchAttemptSource["accept"];
  readonly sessions: MachineSessions;
  readonly render: Render;
}) {
  const attempts = useMountedLaunchAttempts(
    machine,
    { accept, waitForChange: unanswered },
    0,
  );
  return render({ ...sessions, ...attempts });
}

export const boardLaunching = (
  accept: LaunchAttemptSource["accept"] | undefined,
  sessions: MachineSessions,
  render: Render,
): ReactNode =>
  accept === undefined
    ? render(sessions)
    : createElement(LaunchingBoard, { accept, sessions, render });
