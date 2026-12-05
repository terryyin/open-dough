// Owned-draft admission through the real startup CLI: a lost response and an
// interrupted push each resume their one retained candidate. Refused owned
// drafts are proved in execution-admission-source.test.mjs, and a losing
// attempt at a shared allocation in
// workspace-publication-owned-admission-retry.test.mjs.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { readStoryState } from "../../../src/skills/dough-product-backlog/scripts/product-backlog-story-state.mjs";
import {
  exec,
  git,
  lsRemoteSha,
  revParse,
} from "./publication-test-fixtures.mjs";
import {
  listed,
  neverQueued,
  pushFromElsewhere,
  remoteText,
} from "./workspace-publication-admission-fixtures.mjs";
import {
  assertPublishedAgent,
  interruptFirstPush,
  lostPushResponse,
  resumeArgs,
  startProcess,
} from "./workspace-publication-startup-test-fixtures.mjs";

const startCli = fileURLToPath(
  new URL(
    "../../../src/skills/dough-execute-plan/scripts/execution-start.mjs",
    import.meta.url,
  ),
);
const remoteTip = (trunk) => lsRemoteSha(trunk.origin, "refs/heads/main");
const retainedArgs = ({ link, title, ownedDraft }, repository) => [
  "--admit",
  "--link",
  link,
  "--title",
  title,
  "--owned-draft",
  JSON.stringify(ownedDraft),
  "--integration",
  "",
  "--repository",
  repository,
];
const seedPathOf = ({ link }) => `.planning/${link.split("#")[0]}`;

async function draft(trunk, title, goal) {
  const { stdout } = await exec(process.execPath, [
    startCli,
    "draft",
    "--repository",
    trunk.integration,
    "--remote",
    "origin",
    "--target",
    "main",
    "--title",
    title,
    "--goal",
    goal,
  ]);
  return JSON.parse(stdout);
}

async function assertOwnedAdmission(trunk, sha, story) {
  const seed = await remoteText(trunk, sha, seedPathOf(story));
  assert.equal(seed.split("**Identity:**").length, 2);
  assert.ok(seed.includes(`**Identity:** ${story.identity}`));
  assert.ok(seed.includes(`**Goal:** ${story.ownedDraft.goal}`));
  const preparation = readStoryState(seed, story.link);
  assert.equal(preparation.identity, story.identity);
  assert.equal(preparation.approach.kind, "unselected");
  assert.equal(preparation.refinement, "not-refined");
  assert.equal(preparation.assessment.status, "absent");
  const entries = (await listed(trunk, sha)).filter(
    ({ identity }) => identity === story.identity,
  );
  assert.deepEqual(
    entries.map(({ list, href, title }) => [list, href, title]),
    [["Taken", story.link, story.title]],
  );
  await neverQueued(trunk, sha, story.identity);
}

const queueAt = async (trunk, sha) =>
  (await listed(trunk, sha))
    .filter(({ list }) => list === "Backlog list")
    .map(({ identity }) => identity);

async function fixture(t) {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  return trunk;
}

test("a published owned draft survives a lost admission response beside an untouched default checkout", async (t) => {
  const trunk = await fixture(t);
  const retired = ".planning/seeds/SEED-008-past.md";
  await pushFromElsewhere(trunk, retired, () => "---\nid: SEED-008\n---\n");
  const elsewhere = join(trunk.fixture, "elsewhere");
  await git(elsewhere, "rm", retired);
  await git(elsewhere, "commit", "-qm", "Retire seed eight");
  await git(elsewhere, "push", "-q", "origin", "HEAD:main");
  const base = await remoteTip(trunk);
  const initialHead = await revParse(trunk.integration, "HEAD");
  writeFileSync(join(trunk.integration, "trunk.txt"), "staged draft\n");
  await git(trunk.integration, "add", "trunk.txt");
  writeFileSync(join(trunk.integration, "trunk.txt"), "unstaged draft\n");
  writeFileSync(join(trunk.integration, "notes.txt"), "private notes\n");
  const initialStatus = await git(trunk.integration, "status", "--porcelain");
  const story = await draft(
    trunk,
    "Improve the preview",
    "Make the preview clear.",
  );
  assert.equal(story.status, "drafted");
  assert.equal(story.ownedDraft.basis, base);
  assert.equal(story.identity, "SEED-009#ad-hoc-work");
  assert.equal(await remoteTip(trunk), base);
  assert.equal(await remoteText(trunk, base, seedPathOf(story)), null);
  const args = retainedArgs(story, trunk.integration);
  const first = await startProcess(
    trunk,
    "a",
    story.identity,
    args,
    lostPushResponse(trunk),
  ).result;
  assert.equal(first.receipt.status, "resumed", JSON.stringify(first));
  await assertOwnedAdmission(trunk, first.receipt.publishedSha, story);
  assert.deepEqual(
    await queueAt(trunk, first.receipt.publishedSha),
    await queueAt(trunk, base),
  );
  await assertPublishedAgent(first.workspace, "Yui", story.identity);
  assert.equal(
    await remoteText(trunk, first.receipt.publishedSha, "notes.txt"),
    null,
  );
  assert.equal(
    await remoteText(trunk, first.receipt.publishedSha, "trunk.txt"),
    await remoteText(trunk, base, "trunk.txt"),
  );
  const retried = await startProcess(trunk, "a", story.identity, [
    ...args,
    ...resumeArgs(first.receipt),
  ]).result;
  assert.equal(retried.receipt.status, "resumed", JSON.stringify(retried));
  assert.equal(retried.receipt.publishedSha, first.receipt.publishedSha);
  assert.equal(await remoteTip(trunk), first.receipt.publishedSha);
  assert.equal(await revParse(trunk.integration, "HEAD"), initialHead);
  assert.deepEqual(
    await git(trunk.integration, "status", "--porcelain"),
    initialStatus,
  );
});

test("an interrupted admission publishes neither the draft nor Taken and resumes its candidate across an unrelated trunk edit", async (t) => {
  const trunk = await fixture(t);
  const base = await remoteTip(trunk);
  const story = await draft(
    trunk,
    "Keep the draft",
    "Resume exactly this work.",
  );
  const args = retainedArgs(story, trunk.integration);
  await interruptFirstPush(trunk);
  const first = await startProcess(trunk, "a", story.identity, args).result;
  assert.equal(first.receipt.status, "unpublished", JSON.stringify(first));
  assert.equal(await remoteTip(trunk), base);
  assert.equal(await remoteText(trunk, base, seedPathOf(story)), null);
  assert.ok(
    !(await listed(trunk, base)).some(
      ({ identity }) => identity === story.identity,
    ),
  );
  const newer = await pushFromElsewhere(trunk, "trunk.txt", (text) =>
    text.concat("newer\n"),
  );
  const resumed = await startProcess(trunk, "a", story.identity, [
    ...args,
    ...resumeArgs(first.receipt.recovery),
  ]).result;
  assert.equal(resumed.receipt.ok, true, JSON.stringify(resumed));
  const accepted = await remoteTip(trunk);
  assert.equal(await revParse(trunk.origin, `${accepted}^`), newer);
  await assertOwnedAdmission(trunk, accepted, story);
});
