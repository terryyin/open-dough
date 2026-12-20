// A Board frame machine whose reads name the Done history the page needs and
// are answered as the machine answers them: every open session, the Done ones
// the read names, and how many each project keeps. The case holds or fails
// the reads that name history, and reads back what each read named.
import { doneSessionsOf, type MachineAnswer } from "../../src/agentLaunch.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import { historyKeysOf } from "../../src/sessionHistory.ts";
import type { BoardFrameMachine } from "../navigation/board-frame-mount.ts";

type Read = MachineReadSource["readSessionsSince"];

export function historyAnsweringMachine(
  answer: MachineAnswer,
  // How many newest Done sessions every answer also brings, as the opened
  // sidebar list does.
  { latest = 0 }: { readonly latest?: number } = {},
) {
  const revision = "h".repeat(40);
  const asks: { held: string | undefined; names: number }[] = [];
  let gate: Promise<"answer" | "fail"> = Promise.resolve("answer");
  const newest = new Set(doneSessionsOf(answer.records)?.slice(0, latest));
  const read: Read = async (...[held, , options]) => {
    const keys = options?.history?.keys ?? new Set<string>();
    asks.push({ held, names: keys.size });
    if (keys.size > 0 && (await gate) === "fail") return undefined;
    if (held === revision) return { unchanged: true, revision };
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
