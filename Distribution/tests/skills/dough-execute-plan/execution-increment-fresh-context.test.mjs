// A fresh request whose preparation or publication context is incomplete or
// contradictory refuses as context before it touches the workspace: no
// checkout, project command, commit or delivery runs. The workspace named
// here does not exist, so any step past the refusal would fail differently.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { commitPreparedExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-preparation.mjs";
import { prepareAndDeliverFreshIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-fresh.mjs";
import { managedIncrementRequestRefusal } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-request.mjs";
import { makeMe } from "../../support/makeMe.mjs";

test("the fresh usage line lists the landing context option", () => {
  const command = new URL(
    "../../../src/skills/dough-execute-plan/scripts/execution-increment-delivery.mjs",
    import.meta.url,
  );
  const { stderr } = spawnSync(
    process.execPath,
    [fileURLToPath(command), "unknown"],
    {
      encoding: "utf8",
    },
  );
  assert.match(
    stderr,
    /execution-increment-delivery\.mjs fresh .*\[--landing-context PATH\]/,
  );
});

const workspace = "/absent/fresh-workspace";
const quick = () => makeMe.aFreshPreparation.please();
const planned = () => makeMe.aFreshPreparation.plannedIn().please();
const without = (field) => {
  const preparation = quick();
  delete preparation[field];
  return preparation;
};

for (const [description, preparation, error] of [
  ["no commit contract", without("commit"), /commit contract/],
  ["no generation requirement", without("generation"), /generation: missing/],
  ["no formatting requirement", without("formatting"), /formatting: missing/],
  ["no summary requirement", without("summary"), /summary: missing/],
  ["no staging boundaries", without("staging"), /staging boundaries/],
  [
    "planned work without its plan",
    { ...quick(), kind: "planned" },
    /plan and selected slice/,
  ],
  [
    "a plan carrying a caller-authored update",
    {
      ...planned(),
      plan: { path: "PLAN.md", slice: 4, update: { command: ["true"] } },
    },
    /not update/,
  ],
  [
    "ordinary planned completion that does not own its plan",
    { ...planned(), staging: { ownedPaths: ["work.txt"], stagedPaths: [] } },
    /the plan must be included in ownedPaths/,
  ],
  [
    "a command beside an empty notRequired reason",
    { ...quick(), generation: { command: ["true"], notRequired: "" } },
    /generation: invalid or conflicting notRequired/,
  ],
  [
    "a directory as an owned path",
    { ...quick(), staging: { ownedPaths: ["."], stagedPaths: [] } },
    /distinct exact workspace-relative file paths/,
  ],
  [
    "progress declared false",
    { ...quick(), progress: false },
    /progress must be true/,
  ],
  [
    "progress on quick work",
    { ...quick(), progress: true },
    /progress publication requires planned work/,
  ],
  [
    "progress declared as text",
    { ...planned(), progress: "yes" },
    /progress must be true/,
  ],
])
  test(`a preparation with ${description} refuses as context before the workspace`, async () => {
    const result = await commitPreparedExecutionIncrement({
      workspace,
      branch: "exec/story",
      message: "Guarded work\n",
      preparation,
    });
    assert.equal(result.status, "preparation-refused");
    assert.equal(result.operation, "context");
    assert.match(result.error, error);
  });

const publication = {
  workspace,
  branch: "exec/story",
  mode: "story-branch",
  authority: "publish",
  message: "Guarded work\n",
  previouslyPublishedBase: "0123456789abcdef0123456789abcdef01234567",
  targetRef: "refs/heads/exec/story",
  repo: "owner/project",
};

for (const [description, request, error] of [
  [
    "no published base",
    { ...publication, previouslyPublishedBase: undefined },
    /missing previouslyPublishedBase/,
  ],
  ["no target", { ...publication, targetRef: undefined }, /missing targetRef/],
  ["no repository", { ...publication, repo: undefined }, /missing repo/],
  [
    "a Story Branch increment aimed at trunk",
    { ...publication, targetRef: "refs/heads/main" },
    /Story Branch Mode delivers only/,
  ],
])
  test(`publication with ${description} refuses before preparation or delivery`, async () => {
    let delivered = false;
    const result = await prepareAndDeliverFreshIncrement(
      { ...request, preparation: quick() },
      async () => {
        delivered = true;
      },
    );
    assert.equal(result.operation, "publication context");
    assert.match(result.error, error);
    assert.equal(delivered, false);
  });

for (const [mode, targetRef, tracking] of [
  ["story-branch", "refs/heads/exec/story", undefined],
  ["trunk", "refs/heads/main", undefined],
  ["current-branch", "refs/heads/main", undefined],
  ["story-branch", "refs/heads/main", "one-shot"],
])
  test(`${mode}${tracking ? ` ${tracking}` : ""} publication to ${targetRef} is authorized`, () => {
    assert.equal(
      managedIncrementRequestRefusal({
        ...publication,
        mode,
        targetRef,
        tracking,
      }),
      null,
    );
  });
