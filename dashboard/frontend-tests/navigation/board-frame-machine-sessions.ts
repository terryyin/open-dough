// Machine session reads and acceptance replies for Board frame
// ConfiguredDashboard mounts.
import { doneSessionsOf, type MachineAnswer } from "../../src/agentLaunch.ts";
import type { AcceptanceAnswer } from "../../src/agentLaunchClient.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import {
  historyKeysOf,
  type SessionHistory,
} from "../../src/sessionHistory.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { emptyMachineAnswer } from "./board-frame-fixture-text.ts";

export { emptyMachineAnswer } from "./board-frame-fixture-text.ts";

export type BoardFrameMachine = {
  readonly answer?: MachineAnswer & { readonly revision?: string };
  // A case-owned reader it can change, hold pending or fail. Its whole answer
  // reaches the page as the machine answers the history the read names.
  readonly read?: MachineReadSource["readSessionsSince"];
  readonly readRetainedSession?:
    MachineReadSource["readRetainedSession"] | undefined;
  readonly accept?: (
    ...args: Parameters<MachineReadSource["requestAcceptance"]>
  ) => Promise<AcceptanceAnswer>;
  // Answers when a running attempt changed, which asks for a prompt read.
  readonly waitForChange?: MachineReadSource["waitForAttemptChange"];
};

// `records` as the machine answers a read naming `history`: every open session
// and the Done ones it names.
const recordsNamed = (
  records: MachineAnswer["records"],
  { keys, latest }: SessionHistory,
) => {
  const newest = new Set(doneSessionsOf(records)?.slice(0, latest));
  return records.filter(
    (record) =>
      record.doneAt === undefined ||
      newest.has(record) ||
      historyKeysOf(record).some((key) => keys.has(key)),
  );
};

export function boardFrameMachineSessions({
  answer = emptyMachineAnswer(),
  read,
  readRetainedSession,
  accept,
  waitForChange = () => Promise.resolve(undefined),
}: BoardFrameMachine = {}): MachineReadSource {
  const machine = pageReadsSupplying({}).machine;
  const readWhole: MachineReadSource["readSessionsSince"] =
    read ??
    ((...[held, , options]) => {
      const revision = answer.revision ?? "m".repeat(40);
      return Promise.resolve(
        options.fresh !== true && held === revision
          ? { unchanged: true, revision }
          : { ...answer, revision },
      );
    });
  return {
    ...machine,
    readRetainedSession: readRetainedSession ?? machine.readRetainedSession,
    waitForAttemptChange: waitForChange,
    readSessionsSince: async (held, signal, options) => {
      const whole = await readWhole(held, signal, options);
      return whole === undefined || "unchanged" in whole
        ? whole
        : {
            ...whole,
            records: recordsNamed(whole.records, options.history),
          };
    },
    requestAcceptance:
      accept ??
      (() =>
        Promise.resolve({
          kind: "failed",
          explanation: "This Board frame supplies no acceptance.",
        })),
  };
}
