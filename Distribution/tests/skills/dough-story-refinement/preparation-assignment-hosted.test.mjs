// A cloud host's preparation through the production `start` command: the
// announcement stands exactly on the revision its launch verified, or nothing
// is published, claimed or created.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { advanceOriginFromAnotherWriter } from "../dough-execute-plan/publication-test-fixtures.mjs";
import { landWorktree } from "./dough-land-test-fixtures.mjs";
import {
  assertAnnouncedOnceOn,
  branch,
  branchesOf,
  environment,
  hostedClaude,
  hostedClone,
  launchOf,
  pinnedAt,
  standing,
} from "./preparation-assignment-hosted-fixtures.mjs";
import {
  raceNextPush,
  remoteSubjects,
  snapshot,
} from "./preparation-assignment-recovery-fixtures.mjs";
import {
  createWorkspace,
  git,
  identityC,
  planC,
  planStoryC,
  profileOf,
  read,
  refineStoryC,
  releasePreparation,
  remoteChanges,
  remoteFile,
  revParse,
  seedC,
} from "./preparation-assignment-test-fixtures.mjs";

test("a hosted start announces once on the requested revision, keeps its draft unpublished, and lands plan, story and release together", async (t) => {
  const { trunk, workspace, start } = await hostedClone(t);
  const pin = trunk.trunkSha;

  const { code, receipt } = await start(pinnedAt(pin));
  assert.equal(code, 0, JSON.stringify(receipt));
  assert.equal(receipt.status, "announced");
  assert.equal(receipt.requestedRevision, pin);
  assert.equal(receipt.observedRevision, pin);
  const announced = await revParse(trunk.origin, "main");
  assert.equal(receipt.publishedSha, announced);
  await assertAnnouncedOnceOn(trunk, pin, announced);

  refineStoryC(workspace);
  planStoryC(workspace);
  const draft = read(workspace, seedC);
  // Each later preparation skill reruns `start`, with its input or without.
  for (const extra of [pinnedAt(pin), []]) {
    const again = await start(extra);
    assert.equal(again.receipt.status, "continued", JSON.stringify(again));
    assert.equal(again.receipt.allocation, announced);
    assert.equal(again.receipt.requestedRevision, pin);
    assert.equal(again.receipt.observedRevision, pin);
  }
  // An input made for another start does not continue this one.
  for (const [changes, field] of [
    [{ revision: announced }, "revision"],
    [{ launch: "launch-other" }, "launch"],
    [{ identity: "SEED-A#a" }, "identity"],
  ]) {
    const other = await start(pinnedAt(pin, changes));
    assert.equal(other.receipt.status, "hosted-start-refused");
    assert.deepEqual(
      other.receipt.problems.map((problem) => problem.field),
      [field],
    );
  }
  assert.equal(await revParse(trunk.origin, "main"), announced);
  assert.equal(
    await branchesOf(trunk.origin),
    `refs/heads/main ${announced}\n`,
  );
  assert.doesNotMatch(await remoteFile(trunk, "main", seedC), /C is useful/);
  assert.equal(await remoteFile(trunk, "main", planC), null);
  assert.equal(read(workspace, seedC), draft);

  const release = await releasePreparation(workspace, identityC, {
    env: hostedClaude,
  });
  assert.equal(release.receipt.status, "release-staged");
  const landing = await landWorktree({
    worktree: workspace,
    branch,
    message: "Keep story C preparation",
  });
  assert.equal(landing.stopped, null, JSON.stringify(landing));
  const landed = await revParse(trunk.origin, "main");
  assert.equal(await revParse(trunk.origin, `${landed}^`), announced);
  assert.deepEqual((await remoteChanges(trunk, landed)).sort(), [
    `A\t${planC}`,
    `D\t${profileOf("Yui")}`,
    `M\t${seedC}`,
  ]);
});

test("a hosted start without its launch's valid matching input is refused before anything is created, claimed or published", async (t) => {
  const hosted = await hostedClone(t);
  const { trunk, clone, workspace, start } = hosted;
  const pin = trunk.trunkSha;
  const before = await standing(hosted);
  const local = environment();
  const claims = ["--model", `verified at ${pin}`];
  const cases = [
    // No input, whichever host runs it and whatever another argument claims.
    [[], hostedClaude, ["--hosted-start"]],
    [claims, hostedClaude, ["--hosted-start"]],
    [
      claims,
      environment({ CODEX_CAAS_SESSION_ID: "caas-1" }),
      ["--hosted-start"],
    ],
    [[], environment({ CODEX_ENVIRONMENT_ID: "env-1" }), ["--hosted-start"]],
    // An unusable or contradicting input, even in an unrecognized process.
    [["--hosted-start", ""], local, ["--hosted-start"]],
    [["--hosted-start", "null"], local, ["--hosted-start"]],
    [pinnedAt(pin, { revision: undefined }), hostedClaude, ["revision"]],
    [
      pinnedAt(pin, { revision: pin.slice(0, 12), launch: "" }),
      local,
      ["revision", "launch"],
    ],
    [pinnedAt(pin, { version: 2, pin }), local, ["version", "pin"]],
    [pinnedAt(pin, { repository: "example/other" }), local, ["repository"]],
    [pinnedAt(pin, { identity: "SEED-A#a" }), local, ["identity"]],
    [pinnedAt(pin, { target: "release" }), local, ["target"]],
    [pinnedAt(pin, { workflow: "execution" }), local, ["workflow"]],
  ];
  for (const [extra, env, refusedFields] of cases) {
    const { code, receipt, stderr } = await start(extra, { env });
    const seen = JSON.stringify({ extra, receipt, stderr });
    assert.equal(code, 1, seen);
    assert.equal(receipt.status, "hosted-start-refused", seen);
    assert.deepEqual(
      receipt.problems.map(({ field }) => field),
      refusedFields,
      seen,
    );
    assert.doesNotMatch(seen, /s3cret/);
  }

  // A push URL that leads elsewhere is another repository too.
  await git(clone, "config", "remote.origin.pushurl", "git@github.com:a/b.git");
  const elsewhere = await start(pinnedAt(pin));
  assert.equal(elsewhere.receipt.status, "hosted-start-refused");
  assert.match(elsewhere.receipt.error, /remote origin is a\/b/);

  assert.deepEqual(await standing(hosted), before);
  assert.equal(existsSync(workspace), false);
});

test("a workspace without an assignment of its own is left as found when the input is missing", async (t) => {
  const { trunk, start } = await hostedClone(t);
  const { workspace } = await createWorkspace(trunk, "existing");
  const before = await snapshot(workspace, [seedC]);
  const { receipt } = await start([], { at: workspace });
  assert.equal(receipt.status, "hosted-start-refused", JSON.stringify(receipt));
  assert.deepEqual(await snapshot(workspace, [seedC]), before);
  assert.equal(await revParse(trunk.origin, "main"), trunk.trunkSha);
});

test("a clone that does not track the target still starts on its freshly fetched revision and stages the release", async (t) => {
  const { trunk, clone, workspace, start } = await hostedClone(t);
  await git(
    clone,
    "config",
    "remote.origin.fetch",
    "+refs/heads/work:refs/remotes/origin/work",
  );
  const pin = await advanceOriginFromAnotherWriter(trunk.origin);
  await git(trunk.origin, "branch", "work", pin);

  const stale = await start(pinnedAt(trunk.trunkSha));
  assert.equal(stale.receipt.status, "hosted-revision-moved");
  assert.equal(stale.receipt.observedRevision, pin);

  const { receipt } = await start(pinnedAt(pin));
  assert.equal(receipt.status, "announced", JSON.stringify(receipt));
  await assertAnnouncedOnceOn(trunk, pin, receipt.publishedSha);
  const release = await releasePreparation(workspace, identityC, {
    env: hostedClaude,
  });
  assert.equal(
    release.receipt.status,
    "release-staged",
    JSON.stringify(release),
  );
});

test("a local start, also inside a local Codex session, takes no hosted input and still rebuilds on a moved target", async (t) => {
  const { trunk, clone, start } = await hostedClone(t);
  await raceNextPush(trunk, clone, { "rival.txt": "their work\n" });
  const { receipt } = await start([], {
    env: environment({
      CODEX_CI: "1",
      CODEX_SESSION_ID: "session-1",
      CODEX_THREAD_ID: "thread-1",
    }),
  });
  assert.equal(receipt.status, "announced", JSON.stringify(receipt));
  assert.equal("requestedRevision" in receipt, false);
  const [, beneath] = await remoteSubjects(trunk);
  assert.equal(beneath, "rival writer");
  assert.equal(await launchOf(trunk, receipt.publishedSha), "");
});
