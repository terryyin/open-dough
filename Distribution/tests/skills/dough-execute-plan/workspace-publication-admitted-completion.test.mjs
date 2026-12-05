// Git mechanics (not guidance-following), not proof an agent follows guidance.
// Work admitted by the real startup CLI completes through the real backlog
// `complete` CLI, which removes its Taken entry and releases its agent
// profile, and publishing that from its own workspace lands it on current
// trunk while keeping result commits, enduring knowledge, another agent's
// claim, profile and plan, and trunk advances made elsewhere; a repeat changes
// nothing. Which spent story section, seed or plan is deleted is the
// fixture's own `cleanup` edit, so these tests do not assert it. Wrap-up's
// closure publication through `finish` is proved by trunk-closure*.test.mjs.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { publishExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-publication.mjs";
import { git, lsRemoteSha } from "./publication-test-fixtures.mjs";
import {
  admitArgs,
  draftLateStory,
  remoteText,
  storySection,
  withFacts,
  writeDraft,
} from "./workspace-publication-admission-fixtures.mjs";
import {
  admit,
  completeCli,
  lists,
  profileOf,
  publishCompletion,
  remoteProfileNames,
  seedA,
  withoutStory,
} from "./workspace-publication-admitted-completion-fixtures.mjs";

test("admitted planned missions complete in turn, each keeping the other's claim, profile and plan", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const late = draftLateStory(trunk);
  const lateOwned = await admit(trunk, "late", late.args);

  // A retrospective's new correction: a minimal story after Late in seed A,
  // linked to its correction plan, admitted by another agent.
  const correction = "SEED-A#order-notes";
  const correctionPlan = ".planning/slice-plans/R/PLAN.md";
  writeDraft(trunk, correctionPlan, "# Order notes\n\nFinding: file order.\n");
  writeDraft(
    trunk,
    seedA,
    withFacts(
      `${readFileSync(join(trunk.integration, seedA), "utf8")}\n${storySection("order-notes", correction, "Order notes", "List notes in release order.")}`,
      "seeds/A.md#order-notes",
      correction,
      "planned",
      "../slice-plans/R/PLAN.md",
    ),
  );
  const correctionOwned = await admit(
    trunk,
    "correction",
    admitArgs(correction, "seeds/A.md#order-notes", "Order notes"),
  );
  const correctionProfile = await profileOf(trunk, "main", correction);

  // The late mission delivers its result as an ordinary increment.
  writeFileSync(join(lateOwned.workspace, "late.txt"), "late result\n");
  await git(lateOwned.workspace, "add", "late.txt");
  await git(lateOwned.workspace, "commit", "-m", "Late");
  const increment = await publishExecutionIncrement({
    workspace: lateOwned.workspace,
    branch: lateOwned.branch,
    previouslyPublishedBase: lateOwned.sha,
    targetRef: "refs/heads/main",
    validate: async () => ({ ok: true }),
  });
  assert.equal(increment.ok, true, JSON.stringify(increment));

  mkdirSync(join(lateOwned.workspace, "docs"));
  const closed = await publishCompletion(
    trunk,
    lateOwned,
    increment.receipt.sha,
    late.identity,
    {
      cleanup(workspace) {
        writeFileSync(join(workspace, "docs/late.md"), "Late behavior.\n");
        rmSync(join(workspace, ".planning/slice-plans/late"), {
          recursive: true,
        });
        const path = join(workspace, seedA);
        writeFileSync(path, withoutStory(readFileSync(path, "utf8"), "late"));
      },
    },
  );
  const { tip } = closed;
  assert.equal(await remoteText(trunk, tip, "late.txt"), "late result\n");
  assert.equal(
    await remoteText(trunk, tip, "docs/late.md"),
    "Late behavior.\n",
  );
  assert.ok(await remoteText(trunk, tip, correctionPlan));
  assert.ok(await remoteText(trunk, tip, ".planning/slice-plans/A/PLAN.md"));
  assert.deepEqual(await lists(trunk, tip), [
    ["Taken", correction],
    ["Backlog list", "SEED-A#a"],
    ["Backlog list", "SEED-B#b"],
  ]);
  assert.deepEqual(await remoteProfileNames(trunk, tip), [correctionProfile]);

  // Repeating completion and publication changes nothing and removes no
  // other assignment.
  const again = await completeCli(lateOwned.workspace, late.identity);
  assert.equal(again.code, 1);
  assert.match(again.stderr, /Nothing was removed/);
  const repeated = await closed.publish(tip);
  assert.equal(repeated.ok, true, JSON.stringify(repeated));
  assert.equal(await lsRemoteSha(trunk.origin, "refs/heads/main"), tip);

  // The correction closes the same way from its own admission base, onto
  // trunk that has since advanced with the late mission's closure.
  const last = await publishCompletion(
    trunk,
    correctionOwned,
    correctionOwned.sha,
    correction,
    {
      cleanup(workspace) {
        rmSync(join(workspace, ".planning/slice-plans/R"), { recursive: true });
        const path = join(workspace, seedA);
        writeFileSync(
          path,
          withoutStory(readFileSync(path, "utf8"), "order-notes"),
        );
      },
    },
  );
  assert.equal(await remoteText(trunk, last.tip, "late.txt"), "late result\n");
  assert.deepEqual(await lists(trunk, last.tip), [
    ["Backlog list", "SEED-A#a"],
    ["Backlog list", "SEED-B#b"],
  ]);
  assert.deepEqual(await remoteProfileNames(trunk, last.tip), []);
});
