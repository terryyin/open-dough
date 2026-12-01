// The desktop alert for a held automatic start: the inbox's observation
// (`../../server/automaticStartInbox.ts`) offers each newly saved message once
// to an injected sender, after saving it once a serving origin exists, titled
// with the injected project label and opening the serving dashboard's story
// URL. The sender's native protocol: ../sessions/session-alerts-delivery.spec.ts.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  AutomaticStartInbox,
  observeAndNotify,
  type ProjectLabel,
} from "../../server/automaticStartInbox.ts";
import {
  automaticStartMessages,
  machineAutomaticStartMessagesFile,
} from "../../server/automaticStartMessages.ts";
import type {
  TerminalNotificationContent,
  TerminalNotificationSender,
} from "../../server/terminalNotifier.ts";
import { evaluated, title } from "./heldStartEvaluation.ts";

const origin = "http://127.0.0.1:48213";
const openDough: ProjectLabel = () => "Open Dough";
const destination = `${origin}/?project=open-dough&story=SEED-366%23tell-the-developer-why-an-automatic-start-was-held`;
let home: string;
const inboxes: AutomaticStartInbox[] = [];

beforeEach(() => {
  home = mkdtempSync(path.join(tmpdir(), "automatic-start-notification-"));
  vi.stubEnv("HOME", home);
});

afterEach(() => {
  for (const inbox of inboxes.splice(0)) inbox.close();
  vi.unstubAllEnvs();
  rmSync(home, { recursive: true, force: true });
});

// A sender recording what it was offered, each send answering `answer`.
function recording(
  answer: (signal: AbortSignal) => Promise<string | undefined> = () =>
    Promise.resolve(undefined),
) {
  const sent: TerminalNotificationContent[] = [];
  const signals: AbortSignal[] = [];
  const send: TerminalNotificationSender = (content, signal) => {
    sent.push(content);
    signals.push(signal);
    return answer(signal);
  };
  return { sent, signals, send };
}

function observing(send: TerminalNotificationSender) {
  const inbox = new AutomaticStartInbox(
    machineAutomaticStartMessagesFile(),
    () => origin,
    openDough,
    send,
  );
  inboxes.push(inbox);
  return inbox;
}

const saved = () => automaticStartMessages(machineAutomaticStartMessagesFile());

test("a newly saved hold is offered once, naming its project and opening its story on the serving dashboard", async () => {
  await evaluated();
  const sender = recording();

  observing(sender.send);

  await expect.poll(() => sender.sent.length).toBe(1);
  expect(sender.sent).toEqual([
    {
      title: `Open Dough · Automatic start held · ${title}`,
      message: "trunk build failed",
      destination,
    },
  ]);
  expect(await saved()).toMatchObject({ messages: [{ read: false }] });
});

test("a nudge offers a hold kept after the last observation at once", async () => {
  const sender = recording();
  const inbox = observing(sender.send);
  await inbox.nudge();

  await evaluated();
  await inbox.nudge();

  expect(sender.sent).toMatchObject([{ destination }]);
});

test("a hold found before the dashboard serves is saved and offered once it serves", async () => {
  await evaluated();
  const sender = recording();
  const file = machineAutomaticStartMessagesFile();
  const { signal } = new AbortController();

  await observeAndNotify(file, () => undefined, openDough, sender.send, signal);
  const beforeServing = await saved();
  await observeAndNotify(file, () => origin, openDough, sender.send, signal);

  expect(beforeServing).toEqual({ kind: "messages", messages: [] });
  expect(sender.sent).toMatchObject([{ destination }]);
});

test("a reobserved hold is not offered again", async () => {
  await evaluated();
  const sender = recording();
  const file = machineAutomaticStartMessagesFile();
  const { signal } = new AbortController();

  await observeAndNotify(file, () => origin, openDough, sender.send, signal);
  await observeAndNotify(file, () => origin, openDough, sender.send, signal);

  expect(sender.sent).toHaveLength(1);
  expect(await saved()).toMatchObject({ messages: [{ read: false }] });
});

test("a refused delivery leaves the saved hold unread in the inbox", async () => {
  await evaluated();
  const sender = recording(() => Promise.resolve("refused"));

  observing(sender.send);

  await expect.poll(() => sender.sent.length).toBe(1);
  expect(await saved()).toMatchObject({
    kind: "messages",
    messages: [{ reason: "trunk build failed", read: false }],
  });
});

test("closing the inbox aborts a pending send", async () => {
  await evaluated();
  const sender = recording(
    (signal) =>
      new Promise((resolve) => {
        signal.addEventListener("abort", () => {
          resolve(undefined);
        });
      }),
  );
  const inbox = observing(sender.send);
  await expect.poll(() => sender.sent.length).toBe(1);

  inbox.close();

  expect(sender.signals[0]?.aborted).toBe(true);
});
