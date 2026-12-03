import { expect } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { LaunchRecord } from "../../src/agentLaunch.ts";
import type { MachineSessionsRead } from "../../src/machineSessionsRevision.ts";
import type { SessionServices } from "../../src/sessionServices.ts";
import {
  execution,
  mountSessionCards,
  sessionsReading,
} from "../sessions/session-card-mount.ts";
import { cardSession } from "../sessions/session-card-page.ts";
import { terminal, terminalInput } from "../sessions/session-terminal-page.ts";
import { terminalSocket } from "../sessions/session-terminal-socket.ts";

export async function mountTerminalInput({
  connecting = false,
  openingLines = ["Claude Code"],
  program,
  record = execution,
  activity = "working",
  openSession = () => cardSession().openTerminal(),
  ...options
}: Pick<
  NonNullable<Parameters<typeof mountSessionCards>[0]>,
  "viewport" | "transcription" | "storeTerminalImage"
> & {
  readonly connecting?: boolean;
  readonly openingLines?: readonly [string, ...string[]];
  readonly record?: LaunchRecord;
  readonly activity?: "working" | "review";
  readonly program?: {
    readonly opening: string;
    answer(input: string): string;
  };
  readonly openSession?: () => Promise<void>;
} = {}) {
  const sockets: ReturnType<typeof terminalSocket>[] = [];
  const openTerminal: SessionServices["openTerminal"] = () => {
    const attachment = terminalSocket(
      program?.opening ?? `${openingLines.join("\r\n")}\r\n`,
      {
        connecting: connecting && sockets.length === 0,
        ...(program === undefined
          ? {}
          : { answer: (input: string) => program.answer(input) }),
      },
    );
    sockets.push(attachment);
    return attachment.socket;
  };
  const sessions = await mountSessionCards({
    ...options,
    reading: sessionsReading(activity, sessionIn(record, activity)),
    openTerminal,
  });
  await openSession();
  await expect.element(terminalInput).toHaveFocus();
  if (!connecting) {
    for (const line of openingLines) {
      await expect
        .element(terminal.getByText(line, { exact: true }))
        .toBeVisible();
    }
  }
  const attachment = sockets[0];
  if (!attachment) throw new Error("The terminal did not attach.");
  return {
    attachment,
    sent: () => sockets.flatMap(({ sent }) => sent),
    // Holds the next machine-sessions read; the release answers it with the
    // session in this activity.
    holdNextRead: (next: "working" | "review") => {
      let answer: (read: MachineSessionsRead) => void = () => undefined;
      sessions.answerWith(
        new Promise<MachineSessionsRead>((resolve) => {
          answer = resolve;
        }),
      );
      return () => {
        answer(sessionsReading(next, sessionIn(record, next)));
      };
    },
  };
}

function sessionIn(record: LaunchRecord, activity: "working" | "review") {
  return makeMe.anObservedLaunch
    .of(record)
    .withSessionState(makeMe.aSessionState.loaded(activity).please())
    .please();
}
