// Which workflows each host's cloud takes, and that none takes a host's local
// default effort. The story and settings rules are shared by every host
// (./cloud-launch-admission.spec.ts).
import { expect, test } from "vitest";
import {
  cloudRequest,
  cloudStart,
  expectAdmission,
  expectRefusal,
} from "../support/cloudStartCase.ts";

test.each(["refinement", "execution"] as const)(
  "Claude Code cloud takes an %s without the local default effort",
  async (workflow) => {
    const machine = await cloudStart(undefined, "claude");

    await expectAdmission(machine, workflow);

    const request = machine.run.mock.calls[0]?.[0].request;
    expect(request).toMatchObject(cloudRequest(workflow, "claude"));
    expect(request).not.toHaveProperty("effort");
    expect(request).not.toHaveProperty("model");
  },
);

test("a cursor cloud refinement is refused", async () => {
  await expectRefusal(
    await cloudStart(undefined, "cursor"),
    "Grok Build has no cloud",
    "refinement",
  );
});

test("Claude Code cloud refuses a chosen effort", async () => {
  await expectRefusal(
    await cloudStart(undefined, "claude"),
    "Claude Code cloud requires tracked refinement with default settings",
    "refinement",
    { effort: "medium" },
  );
});
