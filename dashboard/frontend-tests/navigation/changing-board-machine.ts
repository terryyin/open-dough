import type { MachineAnswer } from "../../src/agentLaunch.ts";
import type { BoardFrameMachine } from "./board-frame-mount.ts";

// A Board frame machine (`./board-frame-mount.ts`) whose answer the case
// changes: each read answers the latest answer under its own revision, and
// the first change answers the running attempt's wait, which asks for a read.
export function changingBoardMachine(first: MachineAnswer) {
  let answers = 1;
  const revisioned = (answer: MachineAnswer) => ({
    ...answer,
    revision: String(answers).repeat(40),
  });
  let current = revisioned(first);
  let changed: (change: boolean) => void = () => undefined;
  const change = new Promise<boolean>((resolve) => {
    changed = resolve;
  });
  const machine = {
    read: (held) =>
      Promise.resolve(
        held === current.revision
          ? { unchanged: true, revision: current.revision }
          : current,
      ),
    waitForChange: () => change,
  } satisfies BoardFrameMachine;
  return {
    machine,
    answer: (next: MachineAnswer) => {
      answers += 1;
      current = revisioned(next);
      changed(true);
    },
  };
}
