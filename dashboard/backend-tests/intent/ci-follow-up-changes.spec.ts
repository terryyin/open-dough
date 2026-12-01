import { writeFile } from "node:fs/promises";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { CiFollowUpChanges } from "../../server/ciFollowUpChanges.ts";
import { updateRepeat } from "../../server/ciFollowUpRetention.ts";
import { followUpStore, readFollowUps } from "../../server/ciFollowUpStore.ts";
import { caseRefresh } from "../support/fixtureProject.ts";
import { openFollowUpRequest } from "../support/ciFollowUpStreamFixture.ts";
import {
  openFollowUpCheckout,
  source,
} from "../support/landedCiFollowUpReadingCase.ts";

async function openChanges() {
  const checkout = await openFollowUpCheckout();
  const { key, request } = await openFollowUpRequest(
    checkout.revisions.landing,
  );
  const changes = new CiFollowUpChanges(caseRefresh());
  const controller = new AbortController();
  onTestFinished(() => {
    controller.abort();
  });
  return {
    changes,
    request,
    signal: controller.signal,
    save: async (
      change: Parameters<typeof updateRepeat>[1],
      project = source.id,
    ) => {
      let delivered: Promise<void> | undefined;
      await updateRepeat(key, change, undefined, (ledger) => {
        delivered = changes.announce(project, ledger);
      });
      await delivered;
    },
  };
}

test("a saved outcome changes the cards on every open stream for its project", async () => {
  const { changes, signal, save } = await openChanges();
  const first = vi.fn();
  const second = vi.fn();
  await Promise.all([
    changes.subscribe(source, signal, first),
    changes.subscribe(source, signal, second),
  ]);
  const outcome = {
    kind: "recovered",
    explanation: "The repeat recovered",
  } as const;

  await save((request) => ({ ...request, outcome }));

  for (const send of [first, second])
    expect(send).toHaveBeenLastCalledWith(
      expect.objectContaining({
        cards: [expect.objectContaining(outcome)],
      }),
    );
});

test("a saved change outside the card answer leaves the stream quiet", async () => {
  const { changes, signal, save } = await openChanges();
  const send = vi.fn();
  await changes.subscribe(source, signal, send);
  send.mockClear();

  await save((request) => ({
    ...request,
    requestedAt: "2026-11-11T00:00:00Z",
  }));

  expect(send).not.toHaveBeenCalled();
});

test("an announcement for another project does not refresh a stream's cards", async () => {
  const { changes, signal, save } = await openChanges();
  const send = vi.fn();
  const other = makeMe.aPublishedSource.pygardon.please();
  await changes.subscribe(source, signal, send);
  send.mockClear();

  await save(
    (request) => ({
      ...request,
      outcome: { kind: "recovered", explanation: "The repeat recovered" },
    }),
    other.id,
  );

  expect(send).not.toHaveBeenCalled();
});

test("an unreadable ledger supplies no substitute for the last confirmed cards", async () => {
  const { changes, signal, save, request } = await openChanges();
  const shown = vi.fn();
  await changes.subscribe(source, signal, shown);
  await writeFile(followUpStore().file, "{ unreadable");
  const reopening = vi.fn();

  await expect(
    save((saved) => ({
      ...saved,
      outcome: { kind: "slow", explanation: "The repeat remains slow" },
    })),
  ).rejects.toThrow("unreadable");
  await changes.subscribe(source, signal, reopening);

  expect(shown).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      cards: [expect.objectContaining(request.outcome)],
    }),
  );
  expect(reopening).not.toHaveBeenCalled();
  expect((await readFollowUps()).kind).toBe("unreadable");
});
