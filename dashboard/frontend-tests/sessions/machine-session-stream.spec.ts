import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import type { MachineSessionsRead } from "../../src/machineSessionsRevision.ts";
import { controlledRevisionDelivery } from "../observation/revision-stream-delivery-supply.ts";
import {
  execution,
  mountSessionCards,
  sessionsReading,
  workingSession,
} from "./session-card-mount.ts";
import { pageOpened } from "./page-opening-reads.ts";
import { cardSession } from "./session-card-page.ts";

test("a changed notice reconciles the shown card, coalescing a newer burst during the read", async () => {
  const delivery = controlledRevisionDelivery();
  let answer: (value: MachineSessionsRead) => void = () => {
    throw new Error("The pending read has no resolver.");
  };
  const held = new Promise<MachineSessionsRead>((resolve) => {
    answer = resolve;
  });
  const working = workingSession(execution);
  const waiting = makeMe.anObservedLaunch
    .of(execution)
    .withSessionState(makeMe.aSessionState.loaded("waiting").please())
    .please();
  const review = makeMe.anObservedLaunch
    .of(execution)
    .withSessionState(makeMe.aSessionState.loaded("review").please())
    .please();
  const read = vi
    .fn<MachineReadSource["readSessionsSince"]>()
    .mockResolvedValueOnce(sessionsReading("initial", working))
    .mockResolvedValueOnce(sessionsReading("initial", working))
    .mockReturnValueOnce(held)
    .mockResolvedValueOnce(sessionsReading("http-ahead", review))
    .mockResolvedValueOnce(sessionsReading("latest", waiting));
  await mountSessionCards({
    machineReads: { readSessionsSince: read },
    subscribeRevision: delivery.subscribeRevision,
  });
  const { entry, reads } = cardSession();
  await reads("Working");
  await pageOpened(read);
  await expect.poll(() => delivery.subscriptions).toHaveLength(1);
  const callbacks = delivery.subscriptions[0]?.handlers;
  if (callbacks === undefined) throw new Error("Missing stream callbacks");

  callbacks.onSessionsRevision?.("initial");
  callbacks.onSessionsRevision?.("first-change");
  await expect.poll(() => read).toHaveBeenCalledTimes(1);
  expect(read.mock.lastCall?.[0]).toBe("initial");

  callbacks.onSessionsRevision?.("superseded");
  callbacks.onSessionsRevision?.("latest");
  answer(sessionsReading("first-change", waiting));
  await expect.element(entry.getByText("Ready for review")).toBeVisible();
  expect(read).toHaveBeenCalledTimes(2);
  expect(read.mock.lastCall?.[0]).toBe("first-change");

  // HTTP saw an observation before its notice arrived. When the digest
  // later cycles back to the earlier stream token, that is a new change.
  callbacks.onSessionsRevision?.("http-ahead");
  // A developer's click on the entry separates the two notices.
  await entry.getByText("Ready for review").click();
  expect(read).toHaveBeenCalledTimes(2);
  callbacks.onSessionsRevision?.("latest");
  await expect.element(entry.getByText("Needs input")).toBeVisible();
  expect(read.mock.lastCall?.[0]).toBe("http-ahead");

  callbacks.onLost();
  callbacks.onSessionsRevision?.("ended");
  await expect.element(entry.getByText("Needs input")).toBeVisible();
  expect(read).toHaveBeenCalledTimes(3);
});
