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

test("Claude Code cloud takes a refinement without the local default effort", async () => {
  const machine = await cloudStart(undefined, "claude");

  await expectAdmission(machine, "refinement");

  const request = machine.run.mock.calls[0]?.[0].request;
  expect(request).toMatchObject(cloudRequest("refinement", "claude"));
  expect(request).not.toHaveProperty("effort");
  expect(request).not.toHaveProperty("model");
});

test.each([
  ["claude", "execution", "Claude Code cloud cannot run tracked execution yet"],
  ["cursor", "refinement", "Grok Build has no cloud"],
] as const)("a %s cloud %s is refused", async (host, workflow, reason) => {
  await expectRefusal(await cloudStart(undefined, host), reason, workflow);
});

test("Claude Code cloud refuses a chosen effort", async () => {
  await expectRefusal(
    await cloudStart(undefined, "claude"),
    "Claude Code cloud requires tracked refinement with default settings",
    "refinement",
    { effort: "medium" },
  );
});
