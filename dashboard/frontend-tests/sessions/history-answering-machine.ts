// A Board frame machine whose case holds or fails the reads that name Done
// history, changes the answer, and reads back what each read named.
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import type { BoardFrameMachine } from "../navigation/board-frame-mount.ts";

type Read = MachineReadSource["readSessionsSince"];

export function historyAnsweringMachine(first: MachineAnswer) {
  let answers = 1;
  let answer = first;
  const asks: { held: string | undefined; names: number; latest: number }[] =
    [];
  let gate: Promise<"answer" | "fail"> = Promise.resolve("answer");
  const read: Read = async (...[held, , { history }]) => {
    const { keys, latest } = history;
    asks.push({ held, names: keys.size, latest });
    const named = keys.size > 0 || latest > 0;
    if (named && (await gate) === "fail") return undefined;
    const revision = String(answers).padStart(40, "0");
    if (held === revision) return { unchanged: true, revision };
    return { ...answer, revision };
  };
  return {
    machine: { read } satisfies BoardFrameMachine,
    asks,
    // What every later read answers from, under a new revision.
    answer: (next: MachineAnswer) => {
      answers += 1;
      answer = next;
    },
    // Holds every read naming history until `settle`; a failure is theirs
    // alone, and the next read is answered.
    hold: () => {
      let settle: (outcome: "answer" | "fail") => void = () => undefined;
      gate = new Promise((resolve) => {
        settle = resolve;
      });
      return (outcome: "answer" | "fail") => {
        gate = Promise.resolve("answer");
        settle(outcome);
      };
    },
  };
}
