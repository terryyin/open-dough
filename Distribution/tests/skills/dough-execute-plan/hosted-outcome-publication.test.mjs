import assert from "node:assert/strict";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { publishHostedOutcome } from "../../../src/skills/dough-execute-plan/scripts/hosted-outcome-publication.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import {
  captureCheckout,
  cloneAsAnotherWriter,
  exec,
  git,
  lsRemoteSha,
  plantHumanEdit,
  pushExactRef,
} from "./publication-test-fixtures.mjs";

const target = "refs/heads/open-dough/hosted-outcomes";
const initial = "00000000-0000-4000-8000-000000000000";
const success = "00000000-0000-4000-8000-000000000001";
const failure = "00000000-0000-4000-8000-000000000002";

function receipt(launch, outcome, observedAt = "2026-12-20T09:50:05.000Z") {
  return makeMe.aHostedOutcomeReceipt
    .with({
      version: 1,
      project: "owner/project",
      story: "SEED-006#find-atlases",
      workflow: "refinement",
      launch,
      outcome,
      observedAt,
    })
    .please();
}

async function aHostedProject(t) {
  const fixture = await materializeRepository(
    makeMe.aRepository
      .withRevision("trunk", { files: { "trunk.txt": "base\n" } })
      .withBranch("exec/story", "trunk")
      .please(),
  );
  t.after(fixture.cleanup);
  return fixture;
}

async function publishedReceipt(reader, revision, launch) {
  return JSON.parse(
    (await git(reader, "show", `${revision}:receipts/${launch}.json`)).stdout,
  );
}

async function holdBothPushes(origin) {
  await writeFile(
    join(origin, "hooks", "pre-receive"),
    `#!/bin/sh
set -eu
read -r old candidate ref
observations="$(git rev-parse --absolute-git-dir)/push-observations"
mkdir -p "$observations"
printf '%s\n' "$old" > "$observations/$candidate"
remaining=100
while [ "$remaining" -gt 0 ]; do
  set -- "$observations"/*
  [ "$#" -ge 2 ] && exit 0
  remaining=$((remaining - 1))
  sleep 0.05
done
exit 1
`,
    { mode: 0o755 },
  );
}

async function pushedCandidates(origin) {
  const observations = join(origin, "push-observations");
  return new Map(
    await Promise.all(
      (await readdir(observations)).map(async (candidate) => [
        candidate,
        (await readFile(join(observations, candidate), "utf8")).trim(),
      ]),
    ),
  );
}

for (const alreadyPublished of [false, true]) {
  const refCondition = alreadyPublished ? "already exists" : "is absent";
  test(`simultaneous hosted finishes each publish their receipt when the ref ${refCondition}`, async (t) => {
    const { fixture, origin, integration, trunkSha } = await aHostedProject(t);
    const other = join(fixture, "other-writer");
    await cloneAsAnotherWriter(origin, other);
    const reads = new Map();
    if (alreadyPublished) {
      const first = receipt(initial, "succeeded");
      await publishHostedOutcome({ workspace: integration, receipt: first });
      reads.set(initial, first);
    }
    const base =
      (await lsRemoteSha(origin, target)) || "0".repeat(trunkSha.length);
    await plantHumanEdit(integration);
    const before = await captureCheckout(integration);
    const result = receipt(success, "succeeded");
    const otherResult = receipt(failure, "failed");
    reads.set(success, result);
    reads.set(failure, otherResult);
    await holdBothPushes(origin);
    const results = await Promise.allSettled([
      publishHostedOutcome({ workspace: integration, receipt: result }),
      publishHostedOutcome({ workspace: other, receipt: otherResult }),
    ]);
    for (const published of results) {
      if (published.status === "rejected") throw published.reason;
      assert.equal(published.value.status, "published");
    }

    const reader = join(fixture, "fresh-reader");
    await cloneAsAnotherWriter(origin, reader);
    const tip = await lsRemoteSha(origin, target);
    for (const [launch, expected] of reads)
      assert.deepEqual(await publishedReceipt(reader, tip, launch), expected);
    const parent = (await git(reader, "rev-parse", `${tip}^`)).stdout.trim();
    const pushed = await pushedCandidates(origin);
    assert.equal(pushed.size, 3);
    assert.deepEqual([...pushed.values()].sort(), [base, base, parent].sort());
    assert.equal(pushed.get(tip), parent);
    assert.equal(pushed.get(parent), base);
    t.diagnostic(JSON.stringify({ base, parent, tip, pushes: [...pushed] }));
    assert.equal(await lsRemoteSha(origin, "refs/heads/main"), trunkSha);
    assert.equal(await lsRemoteSha(origin, "refs/heads/exec/story"), trunkSha);
    assert.deepEqual(await captureCheckout(integration), before);
  });
}

test("a replay preserves the first timestamp and a competing result cannot replace it", async (t) => {
  const { origin, integration } = await aHostedProject(t);
  const first = receipt(success, "succeeded");
  const published = await publishHostedOutcome({
    workspace: integration,
    receipt: first,
  });
  const replay = await publishHostedOutcome({
    workspace: integration,
    receipt: receipt(success, "succeeded", "2026-12-21T09:50:05.000Z"),
  });
  assert.deepEqual(replay, {
    status: "already-published",
    revision: published.revision,
    receipt: first,
  });
  await assert.rejects(
    publishHostedOutcome({
      workspace: integration,
      receipt: receipt(success, "failed"),
    }),
    /conflicting outcome evidence/,
  );
  assert.equal(await lsRemoteSha(origin, target), published.revision);
  assert.deepEqual(
    await publishedReceipt(origin, published.revision, success),
    first,
  );
});

test("an unrelated branch with the receipt ref name is preserved", async (t) => {
  const { origin, integration, trunkSha } = await aHostedProject(t);
  await pushExactRef(integration, trunkSha, target);
  await assert.rejects(
    publishHostedOutcome({
      workspace: integration,
      receipt: receipt(success, "succeeded"),
    }),
    /another format or project/,
  );
  assert.equal(await lsRemoteSha(origin, target), trunkSha);
});

test("a locally formed candidate cannot confirm an origin-rejected receipt", async (t) => {
  const { origin, integration } = await aHostedProject(t);
  await writeFile(join(origin, "hooks", "pre-receive"), "#!/bin/sh\nexit 1\n", {
    mode: 0o755,
  });
  await assert.rejects(
    publishHostedOutcome({
      workspace: integration,
      receipt: receipt(failure, "failed"),
    }),
    /Origin did not confirm/,
  );
  assert.equal(await lsRemoteSha(origin, target), "");
});

test("the hosted workflow command refuses an origin push URL naming a different project", async (t) => {
  const { integration, origin } = await aHostedProject(t);
  await git(
    integration,
    "remote",
    "set-url",
    "origin",
    "git@github.com:owner/project.git",
  );
  await git(
    integration,
    "remote",
    "set-url",
    "--push",
    "origin",
    "https://github.com/owner/other.git",
  );
  const command = fileURLToPath(
    new URL(
      "../../../src/skills/dough-execute-plan/scripts/hosted-outcome-publication.mjs",
      import.meta.url,
    ),
  );
  await assert.rejects(
    exec(process.execPath, [
      command,
      "--workspace",
      integration,
      "--project",
      "owner/project",
      "--story",
      "SEED-006#find-atlases",
      "--workflow",
      "refinement",
      "--launch",
      success,
      "--outcome",
      "succeeded",
    ]),
    /origin does not match the authorized outcome project/,
  );
  assert.equal(await lsRemoteSha(origin, target), "");
});
