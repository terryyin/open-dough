// The real machine ledger, isolated per case; process boundaries only for
// independently running or restarted machines.
import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { enterEnvironment } from "../skills/dough-execute-plan/fixture-teardown-test-fixtures.mjs";
import {
  registerFollowUpReceipt,
  spendRepeat,
} from "../../../dashboard/server/ciFollowUpAdmission.ts";
import { updateRepeat } from "../../../dashboard/server/ciFollowUpRetention.ts";
import { followUpKey } from "../../../dashboard/server/ciFollowUpStore.ts";

export function repeatMachine(t) {
  const home = mkdtempSync(path.join(tmpdir(), "ci-follow-up-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  enterEnvironment(t, { HOME: home });
  return {
    home,
    file: path.join(home, ".open-dough/dashboard/ci-follow-up.json"),
  };
}
export const registerLanding = ({ project, landing }) =>
  registerFollowUpReceipt(project, landing);

export const spendAllowance = ({ project, landing, request }) =>
  spendRepeat(project, landing, request);

export const updateObservedRepeat = ({ project, landing }) =>
  updateRepeat(followUpKey(project, landing), (request) => ({
    ...request,
    outcome: { ...request.outcome, explanation: "observer updated" },
  }));
// The machine's follow-up ledger as exactly these bytes, before any process.
export function holdLedgerBytes(machine, bytes) {
  mkdirSync(path.dirname(machine.file), { recursive: true });
  writeFileSync(machine.file, bytes);
}
export function ledgerProcess(home, input) {
  const child = fork(
    new URL("../fixtures/ci-follow-up-worker.mjs", import.meta.url),
    [],
    {
      env: { ...process.env, HOME: home, NODE_NO_WARNINGS: "1" },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    },
  );
  let stderr = "";
  child.stderr.on("data", (part) => {
    stderr += part;
  });
  const message = once(child, "message").then(([value]) => value);
  const terminal = once(child, "exit").then(([code, signal]) => ({
    code,
    signal,
    stderr,
  }));
  child.send(input);
  return { child, message, terminal };
}
export async function runLedgerProcess(home, input) {
  const process = ledgerProcess(home, input);
  const message = await process.message;
  const terminal = await process.terminal;
  if (terminal.code !== 0) throw new Error(terminal.stderr);
  return message;
}
