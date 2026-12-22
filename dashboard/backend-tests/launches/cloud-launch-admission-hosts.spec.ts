// Which workflows and settings each host's cloud takes, and that none takes a
// host's local default effort. The story rules are shared by every host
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

test("a cursor cloud refinement is admitted", async () => {
  const machine = await cloudStart(undefined, "cursor");

  await expectAdmission(machine, "refinement");

  expect(machine.run.mock.calls[0]?.[0].request).toMatchObject({
    host: "cursor",
  });
});

test("a cursor cloud execution is admitted", async () => {
  const machine = await cloudStart(undefined, "cursor");

  await expectAdmission(machine, "execution");

  expect(machine.run.mock.calls[0]?.[0].request).toMatchObject({
    host: "cursor",
    workflow: "execution",
  });
});

test("Codex Cloud takes a chosen model and effort", async () => {
  const machine = await cloudStart();
  const chosen = { model: "gpt-5", effort: "high" };

  await expectAdmission(machine, "execution", chosen);

  expect(machine.run.mock.calls[0]?.[0].request).toMatchObject(chosen);
});

test.each([
  ["a chosen model", { model: "opus" }],
  ["a chosen effort", { effort: "medium" }],
])("Claude Code cloud refuses %s", async (...[, chosen]) => {
  await expectRefusal(
    await cloudStart(undefined, "claude"),
    "Claude Code cloud requires tracked refinement with default settings",
    "refinement",
    chosen,
  );
});
