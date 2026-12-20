// A cloud host's execution through the production `start` command: one Take on
// the revision its launch verified, with its story branch, or nothing is
// published, claimed or created.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import {
  queuedReadyRepository,
  queuedSeedWithDependency,
  reviewedStorySeed,
  storyA,
} from "../../support/queued-repository.mjs";
import { raceNextPush } from "../dough-story-refinement/preparation-assignment-recovery-fixtures.mjs";
import {
  branchesOf,
  environment,
  hostedClaude,
  launchOf,
  standing,
} from "./hosted-start-test-fixtures.mjs";
import { git, revParse } from "./publication-test-fixtures.mjs";
import { supplier } from "./workspace-publication-dependency-fixtures.mjs";
import {
  assertTakenOnceOn,
  hostedClone,
  pinnedAt,
  planDeciding,
} from "./workspace-publication-startup-hosted-fixtures.mjs";

const local = environment();
const fieldsOf = ({ problems }) => problems.map(({ field }) => field);

for (const mode of ["plan", "story-branch"])
  test(`a hosted --mode ${mode} start of an undecided plan takes the work once on the requested revision with its story branch`, async (t) => {
    const { trunk, workspace, start, pin } = await hostedClone(t);
    const { code, receipt } = await start(pinnedAt(pin), { mode });
    assert.equal(code, 0, JSON.stringify(receipt));
    assert.equal(receipt.status, "published");
    assert.equal(receipt.requestedRevision, pin);
    assert.equal(receipt.observedRevision, pin);
    assert.equal(await revParse(workspace, "HEAD"), receipt.publishedSha);
    await assertTakenOnceOn(trunk, pin, receipt.publishedSha);
  });

test("a hosted start run again returns its claim, with the input or without, while an input made for another start is refused", async (t) => {
  const { trunk, start, pin } = await hostedClone(t);
  const { publishedSha } = (await start(pinnedAt(pin))).receipt;
  for (const mode of ["plan", "story-branch"])
    for (const extra of [pinnedAt(pin), []]) {
      const { code, receipt } = await start(extra, { mode });
      assert.equal(code, 0, JSON.stringify(receipt));
      assert.equal(receipt.publishedSha, publishedSha);
      assert.equal(receipt.requestedRevision, pin);
      assert.equal(receipt.observedRevision, pin);
    }
  for (const [changes, field] of [
    [{ revision: publishedSha }, "revision"],
    [{ launch: "launch-other" }, "launch"],
  ]) {
    const { receipt } = await start(pinnedAt(pin, changes));
    assert.equal(receipt.status, "hosted-start-refused");
    assert.deepEqual(fieldsOf(receipt), [field]);
  }
  await assertTakenOnceOn(trunk, pin, publishedSha);
});

test("a hosted start without its launch's valid matching input, or asking for another kind of start, is refused before anything is created, claimed or published", async (t) => {
  const hosted = await hostedClone(t);
  const { workspace, start, pin } = hosted;
  const before = await standing(hosted);
  const stripped = ["--hosted-start"];
  const admission = ["--admit", "--link", storyA.href, "--title", "Story A"];
  const resume = ["--starting-revision", pin, "--candidate-sha", pin];
  const cases = [
    // The hosted command with its arguments stripped never starts locally.
    [[], {}, stripped],
    [[], { mode: "story-branch" }, stripped],
    [resume, {}, stripped],
    [[], { env: environment({ CODEX_CAAS_SESSION_ID: "caas-1" }) }, stripped],
    [[], { env: environment({ CODEX_ENVIRONMENT_ID: "env-1" }) }, stripped],
    [[], { mode: "trunk" }, ["--hosted-start", "--mode"]],
    // An unusable or contradicting input, even in an unrecognized process.
    [["--hosted-start", "{"], { env: local }, stripped],
    [pinnedAt("0123abc"), { env: local }, ["revision"]],
    [pinnedAt(pin, { repository: "example/other" }), {}, ["repository"]],
    [pinnedAt(pin, { identity: "SEED-B#b" }), {}, ["identity"]],
    [pinnedAt(pin, { target: "release" }), {}, ["target"]],
    [pinnedAt(pin, { workflow: "refinement" }), {}, ["workflow"]],
    [pinnedAt(pin), { mode: "trunk" }, ["--mode"]],
    [[...pinnedAt(pin), ...admission], { mode: "story-branch" }, ["--admit"]],
    [pinnedAt(pin), { on: "main" }, ["--branch"]],
  ];
  for (const [extra, options, refusedFields] of cases) {
    const { code, receipt } = await start(extra, options);
    const seen = JSON.stringify({ extra, options: options.mode, receipt });
    assert.equal(code, 1, seen);
    assert.equal(receipt.status, "hosted-start-refused", seen);
    assert.deepEqual(fieldsOf(receipt), refusedFields, seen);
    assert.doesNotMatch(seen, /s3cret/);
  }
  assert.deepEqual(await standing(hosted), before);
  assert.equal(existsSync(workspace), false);
});

const trunkMode = "- This plan uses Trunk Mode (`--trunk`).";
for (const [plan, decisions] of [
  ["deciding Trunk Mode", trunkMode],
  [
    "contradicting itself",
    `${trunkMode}\n- Execution runs in Story Branch Mode.`,
  ],
])
  test(`a hosted start refuses a plan ${plan}, whatever mode it requests`, async (t) => {
    const hosted = await hostedClone(t, planDeciding(decisions));
    const { workspace, start, pin } = hosted;
    const before = await standing(hosted);
    for (const mode of ["plan", "story-branch"]) {
      const { receipt } = await start(pinnedAt(pin), { mode });
      assert.equal(
        receipt.status,
        "hosted-start-refused",
        JSON.stringify(receipt),
      );
      assert.deepEqual(fieldsOf(receipt), ["--mode"]);
      assert.equal(receipt.requestedRevision, pin);
      assert.equal(receipt.observedRevision, pin);
    }
    assert.deepEqual(await standing(hosted), before);
    assert.equal(existsSync(workspace), false);
  });

const waiting = makeMe.aSupplierAgreement
  .with({ supplier, state: "waiting" })
  .please();
for (const [story, seed, refusal] of [
  [
    "that is not Ready",
    reviewedStorySeed(storyA, {
      assessment: "not-ready",
      reasons: ["Scope unresolved"],
    }),
    /published preparation is not-ready: Scope unresolved/,
  ],
  [
    "with a blocking dependency",
    queuedSeedWithDependency(storyA, waiting),
    /execution is blocked by SEED-B#b/,
  ],
])
  test(`a hosted start refuses a story ${story} at the requested revision`, async (t) => {
    const hosted = await hostedClone(
      t,
      queuedReadyRepository()
        .withRevision("ineligible", {
          message: "record preparation",
          files: { ".planning/seeds/A.md": seed },
        })
        .please(),
    );
    const { workspace, start, pin } = hosted;
    const before = await standing(hosted);
    const { receipt } = await start(pinnedAt(pin));
    assert.equal(receipt.status, "source-refused", JSON.stringify(receipt));
    assert.match(receipt.error, refusal);
    assert.equal(receipt.requestedRevision, pin);
    assert.equal(receipt.observedRevision, pin);
    assert.deepEqual(await standing(hosted), before);
    assert.equal(existsSync(workspace), false);
  });

test("a local trunk start, also inside a local Codex session, takes no hosted input and still replays onto a moved target", async (t) => {
  const { trunk, clone, start } = await hostedClone(t);
  await raceNextPush(trunk, clone, { "rival.txt": "their work\n" });
  const { receipt } = await start([], {
    mode: "trunk",
    env: environment({ CODEX_CI: "1", CODEX_SESSION_ID: "session-1" }),
  });
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.equal("requestedRevision" in receipt, false);
  const { publishedSha } = receipt;
  assert.equal(
    await branchesOf(trunk.origin),
    `refs/heads/main ${publishedSha}\n`,
  );
  const beneath = await git(trunk.origin, "log", "-1", "--format=%s", "main^");
  assert.equal(beneath.stdout.trim(), "rival writer");
  assert.equal(await launchOf(trunk, publishedSha), "");
});

test("a hosted process without input continues the local trunk claim its publisher holds and adds no story branch", async (t) => {
  const { trunk, start } = await hostedClone(t);
  const taken = await start([], { mode: "trunk", env: local });
  const { publishedSha } = taken.receipt;
  const { receipt } = await start([], { env: hostedClaude });
  assert.equal(receipt.status, "existing", JSON.stringify(receipt));
  assert.equal(receipt.publishedSha, publishedSha);
  assert.equal(
    await branchesOf(trunk.origin),
    `refs/heads/main ${publishedSha}\n`,
  );
});
