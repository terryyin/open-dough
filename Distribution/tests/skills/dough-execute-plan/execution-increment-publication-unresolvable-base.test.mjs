// Git mechanics: a previously published base that names no single commit
// (`resolveCommitId`) is refused after the fetch, before containment, rewrite, push, or
// registration, naming the supplied input, its problem, and the next step.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { publishExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-publication.mjs";
import { resolveCommitId } from "../../../src/skills/dough-execute-plan/scripts/publication-git.mjs";
import {
  git,
  lsRemoteSha,
  remoteHeads,
  revParse,
} from "./publication-test-fixtures.mjs";
import { createManagedFixture } from "./execution-increment-managed-delivery-test-fixtures.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";

const trunkTarget = "refs/heads/main";

// One trunk commit, and a workspace on exec/story one unpublished
// increment.txt commit ahead.
const trunkWithOneIncrement = makeMe.aRepository
  .withRevision("trunk")
  .withWorkspace("exec/story", { from: "trunk" })
  .withUnpublishedRevision("increment", {
    files: { "increment.txt": "increment\n" },
  })
  .please();

// Writes two blobs whose SHA-1 object IDs share the prefix `59b7` and
// answers that prefix.
async function ambiguousPrefix({ fixture, execution }) {
  const paths = ["blob 96\n", "blob 262\n"].map((content, index) => {
    const path = join(fixture, `blob-${index}`);
    writeFileSync(path, content);
    return path;
  });
  await git(execution, "hash-object", "-w", ...paths);
  return "59b7";
}

const unresolvableBases = [
  {
    name: "an unknown string",
    problem: "not-an-object-id",
    base: () => "not-a-commit",
  },
  { name: "a ref name", problem: "not-an-object-id", base: () => "HEAD" },
  {
    name: "an unknown object ID",
    problem: "unknown",
    base: () => "0123456789abcdef",
  },
  {
    name: "an ambiguous four-character prefix",
    problem: "ambiguous",
    base: ambiguousPrefix,
  },
  {
    name: "the increment file's blob ID",
    problem: "not-a-commit",
    base: ({ execution }) => revParse(execution, "HEAD:increment.txt"),
  },
  {
    name: "the candidate's tree ID",
    problem: "not-a-commit",
    base: ({ execution }) => revParse(execution, "HEAD^{tree}"),
  },
];

// The branch, remote branches, and remote-tracking refs a refusal leaves alone.
async function refState({ execution, origin }) {
  return {
    branch: await revParse(execution, "exec/story"),
    remote: await remoteHeads(origin),
    tracking: (
      await git(
        execution,
        "for-each-ref",
        "--format=%(refname) %(objectname)",
        "refs/remotes/",
      )
    ).stdout,
  };
}

function assertRefusal(result, { problem, supplied, candidate }) {
  assert.equal(result.ok, false, JSON.stringify(result));
  assert.equal(result.publication, "stopped");
  assert.equal(result.status, "unresolvable-base");
  assert.equal(result.problem, problem);
  assert.equal(result.receipt, null);
  assert.equal(result.candidate, candidate);
  assert.equal(result.previouslyPublishedBase, supplied);
  assert.match(result.error, new RegExp(JSON.stringify(supplied)));
  assert.match(result.error, new RegExp(problem));
  assert.match(result.error, /full commit ID from the delivery receipt/);
}

test("a previously published base naming no single commit gets its problem", async (t) => {
  const fixture = await materializeRepository(trunkWithOneIncrement);
  t.after(fixture.cleanup);

  for (const { name, problem, base } of unresolvableBases)
    assert.deepEqual(
      await resolveCommitId(fixture.execution, await base(fixture)),
      { problem },
      name,
    );
});

test("an unresolvable previously published base is refused before anything is compared, rewritten, or pushed", async (t) => {
  const fixture = await materializeRepository(trunkWithOneIncrement);
  t.after(fixture.cleanup);
  const supplied = await revParse(fixture.execution, "HEAD:increment.txt");
  // The refusal follows the publication's own fetch, so start after one.
  await git(fixture.execution, "fetch", "origin");
  const before = await refState(fixture);
  const calls = [];

  const result = await publishExecutionIncrement({
    workspace: fixture.execution,
    branch: "exec/story",
    previouslyPublishedBase: supplied,
    targetRef: trunkTarget,
    validate: async () => calls.push("validate"),
    beforePush: async () => calls.push("beforePush"),
    onFetchedTarget: async () => calls.push("onFetchedTarget"),
  });

  assertRefusal(result, {
    problem: "not-a-commit",
    supplied,
    candidate: fixture.candidateSha,
  });
  assert.deepEqual(calls, []);
  assert.deepEqual(await refState(fixture), before);
});

test("managed delivery reports an unresolvable base's status, problem, input, and next step", async (t) => {
  const fixture = await createManagedFixture({
    description: trunkWithOneIncrement,
  });
  t.after(fixture.cleanup);
  const supplied = (
    await revParse(fixture.execution, "HEAD:increment.txt")
  ).slice(0, 12);

  const delivered = await fixture.deliverManagedExecutionIncrement({
    ...fixture.requestBase,
    session: null,
    workspace: fixture.execution,
    branch: "exec/story",
    previouslyPublishedBase: supplied,
    targetRef: trunkTarget,
    repo: "owner/project",
  });

  assertRefusal(delivered, {
    problem: "not-a-commit",
    supplied,
    candidate: fixture.candidateSha,
  });
  assert.equal(delivered.report, "unresolvable-base");
  assert.equal(
    await lsRemoteSha(fixture.origin, trunkTarget),
    fixture.trunkSha,
  );
});
