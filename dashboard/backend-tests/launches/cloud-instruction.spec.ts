// The argument a cloud session starts from, as a shell hands it to the
// installed start command, for any story and target those commands accept.
import { execFileSync } from "node:child_process";
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { parseHostedStart } from "../../../Distribution/src/skills/dough-execute-plan/scripts/hosted-start-input.mjs";
import { cloudInstruction } from "../../server/cloudInstruction.ts";

const revision = "0123456789abcdef0123456789abcdef01234567";
const launch = "5f0c1f9e-6a55-4f0e-9c5f-0a4b1c2d3e4f";
const source = makeMe.aPublishedSource.openDough.please();

const hostedStartIn = (instruction: string) =>
  execFileSync(
    "sh",
    [
      "-c",
      `printf %s ${/--hosted-start ('[^']*')/.exec(instruction)?.[1] ?? ""}`,
    ],
    { encoding: "utf8" },
  );

test.each([
  ["execution", "SEED-1#plain", "main"],
  ["refinement", "SEED-1#plain", "main"],
  ["execution", `SEED-1#it's-"$(id)"-\\`, "release/o'hare"],
] as const)(
  "a cloud %s of %s on %s hands the installed command the exact start",
  (workflow, identity, target) => {
    const instruction = cloudInstruction(
      { ...source, ref: target },
      { host: "codex", identity, workflow },
      revision,
      launch,
    );

    expect(parseHostedStart(hostedStartIn(instruction))).toEqual({
      problems: [],
      input: {
        version: 1,
        repository: source.repository,
        target,
        revision,
        identity,
        workflow,
        launch,
      },
    });
  },
);

test("a story the installed commands would refuse gets no instruction", () => {
  expect(() =>
    cloudInstruction(
      source,
      { host: "codex", identity: "SEED-1#two\tparts", workflow: "execution" },
      revision,
      launch,
    ),
  ).toThrow("identity: invalid");
});
