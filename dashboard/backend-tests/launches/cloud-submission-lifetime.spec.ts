// A cloud submission's checkout lasts exactly as long as its client: every
// way the client or the dashboard ends removes it, and a slow build ends as a
// definite failure.
import { chmodSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { closeCloudClients } from "../../server/hosts/codex/cloud.ts";
import { submissionCheckoutsRemoved } from "../../server/submissionCheckout.ts";
import {
  cloudSubmissionCase,
  type CloudClient,
} from "../support/cloudSubmissionCase.ts";

let machine: Awaited<ReturnType<typeof cloudSubmissionCase>>;
beforeEach(async () => {
  machine = await cloudSubmissionCase();
  onTestFinished(async () => {
    closeCloudClients();
    await submissionCheckoutsRemoved();
  });
});

test.each<[CloudClient, object]>([
  ["completes", { kind: "launched" }],
  ["refuses", { kind: "failed", reason: "refused" }],
  ["never confirms", { kind: "uncertain", reason: "timed-out" }],
])(
  "the checkout is removed after a client that %s",
  async (client, outcome) => {
    machine.installClient(client);
    // Another program's folder beside it stays.
    mkdirSync(path.join(machine.temporary, "theirs"));

    expect(await machine.start().settled).toMatchObject(outcome);

    await expect.poll(machine.checkouts).toEqual(["theirs"]);
    expect(machine.submissions()).toHaveLength(1);
  },
);

test("the checkout is removed when Codex cannot be started", async () => {
  expect(await machine.start().settled).toMatchObject({
    kind: "failed",
    reason: "refused",
    explanation: expect.stringContaining("Cannot start Codex Cloud.") as string,
  });

  await expect.poll(machine.checkouts).toEqual([]);
});

test.each<CloudClient>(["stays connected", "ignores its stop"])(
  "a closing dashboard removes the checkout of a client that %s",
  async (client) => {
    machine.installClient(client);
    expect(await machine.start().settled).toMatchObject({ kind: "launched" });
    const [submission] = machine.submissions();
    expect(existsSync(path.join(submission?.cwd ?? "", ".git"))).toBe(true);

    closeCloudClients();
    await submissionCheckoutsRemoved();

    expect(machine.checkouts()).toEqual([]);
  },
);

// Git copying the published history, held until it is stopped.
function holdCopy() {
  const copying = machine.inMachine("copying");
  machine.installClient("completes");
  machine.afterGit("--refmap=", `touch '${copying}'; sleep 60`);
  return () => existsSync(copying);
}

test("closing the dashboard during the copy stops it and submits nothing", async () => {
  const copying = holdCopy();
  const { settled, close } = machine.start();
  await expect.poll(copying).toBe(true);

  close();
  await submissionCheckoutsRemoved();

  expect(machine.checkouts()).toEqual([]);
  expect(await settled).toMatchObject({ kind: "failed" });
  expect(machine.submissions()).toEqual([]);
});

test("a copy past its limit is a definite failure with nothing submitted", async () => {
  holdCopy();
  vi.stubEnv("DOUGH_SUBMISSION_CHECKOUT_MS", "1000");

  expect(await machine.start().settled).toMatchObject({
    kind: "failed",
    explanation: expect.stringContaining("longer than 1 seconds") as string,
  });

  expect(machine.submissions()).toEqual([]);
  expect(machine.checkouts()).toEqual([]);
});

test("a checkout that cannot be removed is logged and leaves the launch as it was", async () => {
  const warned = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  onTestFinished(() => {
    warned.mockRestore();
  });
  machine.installClient("leaves a folder it cannot clear");

  expect(await machine.start().settled).toMatchObject({ kind: "launched" });

  await submissionCheckoutsRemoved();
  const [submission] = machine.submissions();
  const folder = submission?.cwd ?? "";
  chmodSync(path.join(folder, "locked"), 0o700);
  expect(warned).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining(path.basename(folder)),
  );
});
