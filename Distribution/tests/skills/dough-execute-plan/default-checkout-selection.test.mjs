// The default checkout (`--default-main`) as both workflows' start requests
// and selection decide it: a request naming another checkout, a missing
// checkout or another branch is invalid; a checkout off its top level, on
// another branch or mid-operation is refused as it stands; and only one-shot
// work may ask for it. The installed start commands' refusals are proved at
// default-checkout-session-refusal.test.mjs.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  defaultCheckoutRequest,
  selectDefaultCheckout,
} from "../../../src/skills/dough-execute-plan/scripts/workspace-publication-select.mjs";
import { startRequest } from "../../../src/skills/dough-execute-plan/scripts/execution-start-request.mjs";
import { requestOf } from "../../../src/skills/dough-story-refinement/scripts/preparation-assignment-request.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import { git, indexLockPath, revParse } from "./publication-test-fixtures.mjs";

async function defaultCheckout(t) {
  const { integration } = await materializeLocalCheckout(
    t,
    makeMe.aRepository
      .withRevision("a", { backlog: null, files: { "app.js": "a\n" } })
      .please(),
  );
  return integration;
}

const select = (workspace) =>
  selectDefaultCheckout({ workspace, target: "main" });

test("the default checkout on its target branch is taken as it stands", async (t) => {
  const workspace = await defaultCheckout(t);
  assert.deepEqual(await select(workspace), {
    ok: true,
    role: "default-checkout",
    created: false,
    workspace,
    branch: "main",
    startingRevision: await revParse(workspace, "HEAD"),
  });
});

test("a default checkout on another branch or a detached HEAD is refused", async (t) => {
  const workspace = await defaultCheckout(t);
  await git(workspace, "switch", "--quiet", "-c", "topic");
  assert.match(
    (await select(workspace)).error,
    /on branch topic, not the target branch main/,
  );
  await git(workspace, "switch", "--quiet", "--detach");
  const detached = await select(workspace);
  assert.equal(detached.status, "setup-failed");
  assert.match(detached.error, /on a detached HEAD, not the target branch/);
});

test("a default checkout mid-operation is refused", async (t) => {
  const workspace = await defaultCheckout(t);
  writeFileSync(await indexLockPath(workspace), "");
  const refused = await select(workspace);
  assert.equal(refused.status, "setup-failed");
  assert.match(refused.error, /ongoing Git operation \(index\.lock\)/);
});

test("a directory inside the default checkout is no checkout's top level", async (t) => {
  const workspace = join(await defaultCheckout(t), "nested");
  mkdirSync(workspace);
  const refused = await select(workspace);
  assert.equal(refused.status, "setup-failed");
  assert.match(refused.error, /is not a checkout's top level/);
});

test("a default-checkout request names the existing checkout itself on its target", async (t) => {
  const workspace = await defaultCheckout(t);
  const elsewhere = join(workspace, "..", "elsewhere");
  const request = { workspace, target: "main" };
  assert.deepEqual(defaultCheckoutRequest(request).request, {
    ...request,
    integration: undefined,
    repository: workspace,
    branch: "main",
  });
  for (const [mismatch, error] of [
    [{ workspace: elsewhere }, /does not exist/],
    [{ integration: elsewhere }, /--integration must name/],
    [{ repository: elsewhere }, /--repository must name/],
    [{ branch: "topic" }, /omit --branch or name main/],
  ])
    assert.match(
      defaultCheckoutRequest({ ...request, ...mismatch }).error,
      error,
    );
});

test("tracked execution or assigned preparation cannot ask for the default checkout", () => {
  const tracked = startRequest({
    workspace: "/checkout",
    branch: "story",
    identity: "dana",
    publisherId: "dana",
    mode: "story-branch",
    target: "main",
    defaultMain: true,
  });
  assert.equal(tracked.status, "invalid-request");
  assert.match(tracked.error, /--default-main applies to one-shot work/);
  const assigned = requestOf("start", {
    workspace: "/checkout",
    identity: "dana",
    target: "main",
    defaultMain: true,
    pushAuthorized: true,
  });
  assert.equal(assigned.status, "invalid-request");
  assert.match(
    assigned.error,
    /--default-main applies to one-shot preparation/,
  );
});
