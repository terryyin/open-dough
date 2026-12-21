// The argument a cloud session starts from, as a shell hands it to the
// installed start command, for any story and target those commands accept.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { cloudInstruction } from "../../server/cloudInstruction.ts";
import { hostedStartIn } from "../support/hostedStartIn.ts";

const revision = "0123456789abcdef0123456789abcdef01234567";
const launch = "5f0c1f9e-6a55-4f0e-9c5f-0a4b1c2d3e4f";
const source = makeMe.aPublishedSource.openDough.please();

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

    expect(hostedStartIn(instruction)).toEqual({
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

test.each(["claude", "codex"] as const)(
  "a %s cloud refinement may publish its session record, but not its branch",
  (host) => {
    const instruction = cloudInstruction(
      { ...source, ref: "release" },
      { host, identity: "SEED-1#plain", workflow: "refinement" },
      revision,
      launch,
    );

    expect(instruction).toContain(
      "I authorize creation of a hosted workspace, one preparation branch that stays unpublished in it, and publication on origin/release of one Preparing announcement, the preparation landing with its release, and its session record, for this story only. No execution, no pull request, no force push.",
    );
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
