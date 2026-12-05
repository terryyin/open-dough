// A resumed claim's agent is the one its claim commit's execution profile
// names, whoever authored that commit, and the reused workspace authors as
// that agent again. Resumed starts are proved through the real startup command
// in workspace-publication-startup-agent-resume.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  queuedReadyRepository,
  storyA,
  storyB,
  takeRevision,
} from "../../support/queued-repository.mjs";
import {
  integrationDeveloper,
  materializeLocalCheckout,
} from "../../support/repository-fixture.mjs";
import { git } from "./publication-test-fixtures.mjs";
import { claimReceiptAgent } from "../../../src/skills/dough-execute-plan/scripts/execution-start-agent.mjs";
import { backlogPath } from "../../../src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";

test("a claim commit the developer authored resumes under the agent its profile names", async (t) => {
  const take = takeRevision({
    story: storyA,
    queued: [storyB],
    agent: "Yui",
    committer: integrationDeveloper,
  });
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository()
      .withRevision("taken", { ...take, author: integrationDeveloper })
      .please(),
  );
  const workspace = trunk.integration;
  const receipt = await claimReceiptAgent(
    { workspace, identity: storyA.identity, backlogPath },
    undefined,
    trunk.revisions.taken,
  );
  assert.deepEqual(receipt, {
    agent: "Yui-chan",
    workspaceAuthorship: "configured",
  });
  assert.match(
    (await git(workspace, "var", "GIT_AUTHOR_IDENT")).stdout,
    /^Yui-chan <yui-chan@example\.org> /,
  );
});
