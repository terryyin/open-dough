// Admission that must not publish, driven through the real startup CLI
// against a local bare remote: a refused source and a story edited both on
// trunk and in the draft write nothing and keep every draft, and missing
// publication authority creates nothing. Which sources are refused is proved
// in execution-admission-source.test.mjs, and which edits conflict in
// execution-admission-reconcile.test.mjs.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import {
  queuedReadyRepository,
  readyStoryState,
  storyB,
  storySeed,
} from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { lsRemoteSha } from "./publication-test-fixtures.mjs";
import { startCliResult } from "./workspace-publication-fixtures.mjs";
import {
  admitArgs,
  pushFromElsewhere,
  remoteText,
  storySection,
  writeDraft,
} from "./workspace-publication-admission-fixtures.mjs";
import { startExecution } from "../../../src/skills/dough-execute-plan/scripts/execution-start.mjs";

const seedPath = ".planning/seeds/A.md";
const storyN = { identity: "SEED-A#n", link: "seeds/A.md#n" };

test("a refused admission writes nothing and keeps its draft", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const draft = `${readFileSync(join(trunk.integration, seedPath), "utf8")}\n${storySection("n", storyN.identity, "Story N", "Deliver N.")}`;
  writeDraft(trunk, seedPath, draft);
  const { receipt, workspace } = await startCliResult(
    trunk,
    "trunk",
    admitArgs(storyN.identity, storyN.link, "Story N"),
  );
  assert.equal(receipt.status, "source-refused", JSON.stringify(receipt));
  assert.match(receipt.error, /preparation facts/);
  assert.equal(existsSync(workspace), false);
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    trunk.trunkSha,
  );
  assert.equal(readFileSync(join(trunk.integration, seedPath), "utf8"), draft);
});

test("a story edited both on trunk and in the draft stops with both versions intact", async (t) => {
  const seedB = ".planning/seeds/B.md";
  const storyC = makeMe.aBacklogEntry
    .with({ identity: "SEED-B#c", href: "seeds/B.md#c", title: "Story C" })
    .please();
  const trunk = await materializeRepository(
    queuedReadyRepository()
      .withRevision("unlisted-c", {
        message: "story c",
        files: {
          [seedB]: `${storySeed(storyB, "Execute B.")}\n${storySection("c", storyC.identity, storyC.title, "Deliver C.")}`,
        },
        storyStates: [
          readyStoryState(storyB),
          {
            identity: storyC.identity,
            href: storyC.href,
            ...makeMe.aStoryPreparation
              .with({ refinement: "refined", approach: "unselected" })
              .please(),
          },
        ],
      })
      .please(),
  );
  t.after(trunk.cleanup);
  const original = readFileSync(join(trunk.integration, seedB), "utf8");
  const tip = await pushFromElsewhere(trunk, seedB, (text) =>
    text.replace("Deliver C.", "Deliver C on trunk."),
  );
  const draft = original.replace("Deliver C.", "Deliver C locally.");
  writeFileSync(join(trunk.integration, seedB), draft);
  const { receipt, workspace } = await startCliResult(
    trunk,
    "trunk",
    admitArgs(storyC.identity, storyC.href, storyC.title),
  );
  assert.equal(receipt.status, "source-conflict", JSON.stringify(receipt));
  assert.equal(receipt.path, seedB);
  assert.equal(existsSync(workspace), false);
  assert.equal(await lsRemoteSha(trunk.origin, "refs/heads/main"), tip);
  assert.match(await remoteText(trunk, tip, seedB), /Deliver C on trunk\./);
  assert.equal(readFileSync(join(trunk.integration, seedB), "utf8"), draft);
});

test("without publication authority admission fetches and creates nothing", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const refused = await startExecution({
    integration: trunk.integration,
    workspace: join(trunk.fixture, "unauthorized"),
    branch: "exec/unauthorized",
    identity: storyN.identity,
    publisherId: "unauthorized",
    mode: "trunk",
    target: "main",
    admit: true,
    link: storyN.link,
    title: "Story N",
    workspaceAuthorized: true,
  });
  assert.equal(refused.status, "authority-required");
  assert.equal(existsSync(join(trunk.fixture, "unauthorized")), false);
});
