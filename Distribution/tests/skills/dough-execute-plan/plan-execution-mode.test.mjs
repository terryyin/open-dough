// Which execution mode a published plan's Current decisions decide.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  planExecutionMode,
  planModeDecisions,
} from "../../../src/skills/dough-execute-plan/scripts/plan-execution-mode.mjs";

const plan = (decisions, rest = "") =>
  `# Plan\n\n## Current decisions\n\n${decisions}\n\n## Ordered slices\n\n${rest}\n`;

for (const [decisions, mode] of [
  ["- **Trunk Mode (`--trunk`).** The capture must reach trunk.", "trunk"],
  ["- Execution runs in Trunk Mode (`--trunk`).", "trunk"],
  ["- This plan uses Trunk Mode (`--trunk`).", "trunk"],
  ["- Execute in Trunk Mode (`--trunk`): slice 2 observes trunk.", "trunk"],
  ["- This plan uses Story Branch Mode.", "story-branch"],
])
  test(`"${decisions}" decides ${mode} mode`, () => {
    assert.equal(planExecutionMode(plan(decisions)), mode);
  });

for (const [name, text] of [
  [
    "a rationale mentioning a mode",
    plan("- Trunk Mode would skip review, so keep the default."),
  ],
  [
    "a quoted command example",
    plan("- Start with `execution-start.mjs start --mode trunk`."),
  ],
  ["a fenced command example", plan("```\nThis plan uses Trunk Mode\n```")],
  [
    "a slice or checkpoint mention",
    plan("- Reuse the source reader.", "Slice 2 runs in Trunk Mode."),
  ],
  [
    "contradicting decisions",
    plan("- This plan uses Trunk Mode.\n- This plan uses Story Branch Mode."),
  ],
])
  test(`${name} decides no mode`, () => {
    assert.equal(planExecutionMode(text), undefined);
  });

test("a silent plan decides nothing while a contradicting one decides both modes", () => {
  assert.deepEqual(planModeDecisions(plan("- Reuse the source reader.")), []);
  assert.deepEqual(
    planModeDecisions(
      plan("- This plan uses Trunk Mode.\n- This plan uses Story Branch Mode."),
    ),
    ["trunk", "story-branch"],
  );
});
