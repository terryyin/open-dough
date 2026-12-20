// A Board frame machine whose reads name the Done history the page needs and
// are answered as the machine answers them: every open session, the Done ones
// the read names, and how many each project keeps. The case holds or fails
// the reads that name history, changes the answer, and reads back what each
// read named.
import { doneSessionsOf, type MachineAnswer } from "../../src/agentLaunch.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import { historyKeysOf } from "../../src/sessionHistory.ts";
import type { BoardFrameMachine } from "../navigation/board-frame-mount.ts";

type Read = MachineReadSource["readSessionsSince"];

export function historyAnsweringMachine(first: MachineAnswer) {
  let answers = 1;
  let answer = first;
  const asks: { held: string | undefined; names: number; latest: number }[] =
    [];
  let gate: Promise<"answer" | "fail"> = Promise.resolve("answer");
  const read: Read = async (...[held, , options]) => {
    const keys = options?.history?.keys ?? new Set<string>();
    const latest = options?.history?.latest ?? 0;
    asks.push({ held, names: keys.size, latest });
    const named = keys.size > 0 || latest > 0;
    if (named && (await gate) === "fail") return undefined;
    const revision = String(answers).padStart(40, "0");
    if (held === revision) return { unchanged: true, revision };
    const newest = new Set(doneSessionsOf(answer.records)?.slice(0, latest));
    return {
      ...answer,
      revision,
      records: answer.records.filter(
        (record) =>
          record.doneAt === undefined ||
          newest.has(record) ||
          historyKeysOf(record).some((key) => keys.has(key)),
      ),
    };
  };
  return {
    machine: { read, namesHistory: true } satisfies BoardFrameMachine,
    asks,
    // What every later read answers from, under a new revision.
    answer: (next: MachineAnswer) => {
      answers += 1;
      answer = next;
    },
    // Holds every read naming history until `settle`.
    hold: () => {
      let settle: (outcome: "answer" | "fail") => void = () => undefined;
      gate = new Promise((resolve) => {
        settle = resolve;
      });
      return (outcome: "answer" | "fail") => {
        settle(outcome);
      };
    },
  };
}
