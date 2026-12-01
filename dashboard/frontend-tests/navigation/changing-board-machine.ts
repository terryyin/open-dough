import type { MachineAnswer } from "../../src/agentLaunch.ts";
import type { BoardFrameMachine } from "./board-frame-mount.ts";

// A Board frame machine (`./board-frame-mount.ts`) whose answer the case
// changes. Each read returns the latest answer under its own revision.
// `answer` also resolves the running attempt's wait, prompting a read.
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
  const setAnswer = (next: MachineAnswer) => {
    answers += 1;
    current = revisioned(next);
  };
  return {
    machine,
    // Changes what the next read sees when acceptance itself prompts it.
    setAnswer,
    answer: (next: MachineAnswer) => {
      setAnswer(next);
      changed(true);
    },
  };
}
