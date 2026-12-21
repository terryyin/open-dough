import { afterEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { LaunchWithState } from "../../src/agentLaunch.ts";
import type { MachineSessionsChanges } from "../../src/machineSessionsChanges.ts";
import { readMachineSessionsSince } from "../../src/machineSessionsReads.ts";
import {
  sessionsChangesHeader,
  sessionsRevisionHeader,
} from "../../src/machineSessionsRevision.ts";
import { sessionKey } from "../../src/sessionReference.ts";
import { controlledRevisionDelivery } from "../observation/revision-stream-delivery-supply.ts";
import {
  execution,
  markedExecution,
  mountSessionCards,
  sessionsReading,
  workingSession,
} from "./session-card-mount.ts";
import { cardSession } from "./session-card-page.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

function inState(state: "waiting" | "review"): LaunchWithState {
  return makeMe.anObservedLaunch
    .of(execution)
    .withSessionState(makeMe.aSessionState.loaded(state).please())
    .please();
}

function changes(
  base: string,
  revision: string,
  record: LaunchWithState,
): MachineSessionsChanges {
  const key = sessionKey(record.session);
  return {
    revision,
    base,
    records: { [key]: record },
    order: [key],
    fields: {},
    dropped: [],
  };
}

// Mounts the page over the real HTTP overview reader, answering both of its
// opening GETs with the working session and each later one with the next of
// `answers`, once it shows that session and holds the revision stream.
async function mountServedBy(later: unknown[]) {
  const working = sessionsReading("initial", workingSession(execution));
  const answers = [working, working, ...later];
  const delivery = controlledRevisionDelivery();
  const fetched = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json(answers.shift())),
  );
  vi.stubGlobal("fetch", fetched);
  await mountSessionCards({
    machineReads: { readSessionsSince: readMachineSessionsSince },
    subscribeRevision: delivery.subscribeRevision,
  });
  const { entry, reads } = cardSession();
  await reads("Working");
  await expect.poll(() => delivery.subscriptions).toHaveLength(1);
  const callbacks = delivery.subscriptions[0]?.handlers;
  if (callbacks === undefined) throw new Error("Missing stream callbacks");
  const announce = (revision: string) => {
    callbacks.onSessionsRevision?.(revision);
  };
  await expect
    .poll(() => fetched.mock.calls[1]?.[1]?.signal?.aborted)
    .toBe(true);
  const sent = (call: number) =>
    new Headers(fetched.mock.calls[call]?.[1]?.headers);
  return { entry, fetched, sent, announce };
}

test("a warm page applies the overview's changes to its own last full answer", async () => {
  const { entry, sent, announce } = await mountServedBy([
    changes("initial", "second", inState("review")),
  ]);

  announce("second");

  await expect.element(entry.getByText("Ready for review")).toBeVisible();
  expect(sent(1).get(sessionsChangesHeader)).toBeNull();
  expect(sent(2).get(sessionsRevisionHeader)).toBe("initial");
  expect(sent(2).get(sessionsChangesHeader)).not.toBeNull();
});

test("changes the page cannot apply are replaced by one full read it continues from", async () => {
  const { entry, fetched, sent, announce } = await mountServedBy([
    changes("not-held", "third", inState("waiting")),
    sessionsReading("third", inState("waiting")),
    changes("third", "fourth", inState("review")),
  ]);

  announce("third");
  await expect.element(entry.getByText("Needs input")).toBeVisible();
  expect(fetched).toHaveBeenCalledTimes(4);
  expect(sent(3).get(sessionsRevisionHeader)).toBeNull();
  expect(sent(3).get(sessionsChangesHeader)).toBeNull();

  announce("fourth");
  await expect.element(entry.getByText("Ready for review")).toBeVisible();
  expect(fetched).toHaveBeenCalledTimes(5);
  expect(sent(4).get(sessionsRevisionHeader)).toBe("third");
});

test("changes marking a session done take it out of the working listing", async () => {
  const marked = markedExecution();
  if (marked.kind !== "marked") throw new Error("Missing marked record");
  const { entry, fetched, announce } = await mountServedBy([
    changes("initial", "fifth", marked.record),
  ]);

  announce("fifth");

  await expect.element(entry).not.toBeInTheDocument();
  expect(fetched).toHaveBeenCalledTimes(3);
});
