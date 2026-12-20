// Machine session reads and acceptance replies for Board frame
// ConfiguredDashboard mounts.
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import type { AcceptanceAnswer } from "../../src/agentLaunchClient.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { emptyMachineAnswer } from "./board-frame-fixture-text.ts";

export { emptyMachineAnswer } from "./board-frame-fixture-text.ts";

export type BoardFrameMachine = {
  readonly answer?: MachineAnswer & { readonly revision?: string };
  // A case-owned reader it can change, hold pending or fail.
  readonly read?: MachineReadSource["readSessionsSince"];
  // Whether the page's reads name the Done history its views need.
  readonly namesHistory?: boolean;
  readonly readRetainedSession?:
    MachineReadSource["readRetainedSession"] | undefined;
  readonly accept?: (
    ...args: Parameters<MachineReadSource["requestAcceptance"]>
  ) => Promise<AcceptanceAnswer>;
  // Answers when a running attempt changed, which asks for a prompt read.
  readonly waitForChange?: MachineReadSource["waitForAttemptChange"];
};

export function boardFrameMachineSessions({
  answer = emptyMachineAnswer(),
  read,
  namesHistory = false,
  readRetainedSession,
  accept,
  waitForChange = () => Promise.resolve(undefined),
}: BoardFrameMachine = {}): MachineReadSource {
  const machine = pageReadsSupplying({}).machine;
  return {
    ...machine,
    namesHistory,
    readRetainedSession: readRetainedSession ?? machine.readRetainedSession,
    waitForAttemptChange: waitForChange,
    readSessionsSince:
      read ??
      ((...args) => {
        const [held, , options] = args;
        const revision = answer.revision ?? "m".repeat(40);
        return Promise.resolve(
          options?.fresh !== true && held === revision
            ? { unchanged: true, revision }
            : { ...answer, revision },
        );
      }),
    requestAcceptance:
      accept ??
      (() =>
        Promise.resolve({
          kind: "failed",
          explanation: "This Board frame supplies no acceptance.",
        })),
  };
}
