// Git mechanics: Trunk Mode reconciliation that leaves the pre-rebase SHA as
// the candidate refuses before any push.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { publishExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-publication.mjs";
import {
  advanceOriginFromAnotherWriter,
  git,
  lsRemoteSha,
  revParse,
} from "./publication-test-fixtures.mjs";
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

test("an unpublished candidate already on the advanced target refuses a no-op rebase and pushes nothing", async (t) => {
  const { origin, execution, trunkSha, cleanup } = await materializeRepository(
    trunkWithOneIncrement,
  );
  t.after(cleanup);
  const advancedTip = await advanceOriginFromAnotherWriter(origin);
  // The branch already sits on the advanced tip while the caller still names
  // the older base, so reconciling leaves the candidate unchanged.
  await git(execution, "fetch", "origin");
  await git(execution, "rebase", "origin/main");
  const candidate = await revParse(execution, "exec/story");

  await assert.rejects(
    publishExecutionIncrement({
      workspace: execution,
      ...makeMe.anIncrementPublication
        .with({
          branch: "exec/story",
          previouslyPublishedBase: trunkSha,
          targetRef: trunkTarget,
        })
        .please(),
      validate: async () => ({ ok: true }),
    }),
    /rebase left the pre-rebase SHA as the candidate/,
  );
  assert.equal(await lsRemoteSha(origin, trunkTarget), advancedTip);
  assert.equal(await revParse(execution, "exec/story"), candidate);
});
