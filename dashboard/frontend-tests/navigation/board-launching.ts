// A Board whose launches ask ACCEPT through the page's own launch path, follow
// the machine answers a case supplies, and read published work afresh through
// READ AFRESH. Without ACCEPT the Board keeps SESSIONS as supplied, which
// refuse a launch.
import { createElement, type ReactNode } from "react";
import type { MachineSessions } from "../../src/agentLaunches.ts";
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import type { PublishedWork } from "../../src/publishedWork.ts";
import { shownSnapshotOf } from "../../src/startupReconciliation.ts";
import { unanswered } from "../../test-support/support/waitUntil.ts";
import { useMountedLaunchAttempts } from "../launches/mounted-launch-attempts.ts";

type Render = (launches: MachineSessions) => ReactNode;

export type BoardLaunching = {
  // The local service's answer to a launch.
  readonly accept: LaunchAttemptSource["accept"];
  // Without it the published snapshot stays under a read.
  readonly readAfresh?: () => void;
  // Without it no attempt can be read by its ID.
  readonly readRetainedAttempt?: MachineReadSource["readRetainedAttempt"];
};

// The machine's latest answer, and how many reads of it were answered.
export type MachineReading = {
  readonly machine: MachineAnswer;
  readonly answeredAsk: number;
};

type LaunchingBoardProps = {
  readonly launching: BoardLaunching;
  readonly reading: MachineReading;
  readonly work: PublishedWork | undefined;
  readonly sessions: MachineSessions;
  readonly render: Render;
};

function LaunchingBoard({
  launching: { accept, readAfresh, readRetainedAttempt },
  reading: { machine, answeredAsk },
  work,
  sessions,
  render,
}: LaunchingBoardProps) {
  const attempts = useMountedLaunchAttempts(
    machine,
    { accept, waitForChange: unanswered },
    answeredAsk,
    {
      ...(readRetainedAttempt && { readRetainedAttempt }),
      ...(readAfresh && {
        published: {
          shown: work && shownSnapshotOf(work, true),
          reading: false,
          readAfresh,
        },
      }),
    },
  );
  return render({ ...sessions, ...attempts });
}

export const boardLaunching = ({
  launching,
  ...props
}: Omit<LaunchingBoardProps, "launching"> & {
  readonly launching: BoardLaunching | undefined;
}): ReactNode =>
  launching === undefined
    ? props.render(props.sessions)
    : createElement(LaunchingBoard, { launching, ...props });
