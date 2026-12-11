import assert from "node:assert/strict";
import { test } from "node:test";
import { git } from "../../src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { agentIdentity } from "../../src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { makeMe } from "./makeMe.mjs";
import { materializeRepository } from "./repository-fixture.mjs";

test("each copy of a described workspace is its own worktree whose later commits carry the declared checkout identity", async (t) => {
  const developer = {
    name: "Execution Worktree",
    email: "execution@example.test",
  };
  const description = makeMe.aRepository
    .withRevision("trunk")
    .withWorkspace("exec/story", { from: "trunk", checkoutIdentity: developer })
    .withUnpublishedRevision("increment", {
      files: { "increment.txt": "increment\n" },
    })
    .please();
  const first = await materializeRepository(description);
  t.after(first.cleanup);
  const second = await materializeRepository(description);
  t.after(second.cleanup);
  const read = async (checkout, ...args) =>
    (await git(checkout, ...args)).stdout.trim();

  await git(first.execution, "commit", "--allow-empty", "-m", "later work");

  assert.equal(
    await read(first.execution, "log", "-1", "--format=%cn <%ce>"),
    "Execution Worktree <execution@example.test>",
  );
  assert.equal(
    await read(second.execution, "rev-parse", "HEAD"),
    second.candidateSha,
  );
  for (const copy of [first, second])
    assert.equal(
      await read(copy.integration, "worktree", "list", "--porcelain"),
      [
        `worktree ${copy.integration}`,
        `HEAD ${copy.trunkSha}`,
        "branch refs/heads/main",
        "",
        `worktree ${copy.execution}`,
        `HEAD ${await read(copy.execution, "rev-parse", "HEAD")}`,
        "branch refs/heads/exec/story",
      ].join("\n"),
    );
});

test("a workspace's declared agent is applied through real per-worktree authorship", async (t) => {
  const { agent, email } = agentIdentity("Yui");
  const { execution, cleanup } = await materializeRepository(
    makeMe.aRepository
      .withRevision("trunk")
      .withWorkspace("exec/story", { from: "trunk", agent })
      .please(),
  );
  t.after(cleanup);
  const read = async (...args) => (await git(execution, ...args)).stdout.trim();

  assert.equal(
    await read("config", "--worktree", "--get", "author.name"),
    agent,
  );
  assert.equal(
    await read("config", "--worktree", "--get", "author.email"),
    email,
  );
  assert.equal(
    await read("config", "--get", "extensions.worktreeConfig"),
    "true",
  );
});

test("a workspace's declared checkout identity stays with its worktree and leaves the integration checkout's own", async (t) => {
  const integrationIdentity = { name: "Integ", email: "integ@example.test" };
  const workspaceIdentity = { name: "Work", email: "work@example.test" };
  const { integration, execution, cleanup } = await materializeRepository(
    makeMe.aRepository
      .withCheckoutIdentity(integrationIdentity)
      .withRevision("trunk")
      .withWorkspace("exec/story", {
        from: "trunk",
        checkoutIdentity: workspaceIdentity,
      })
      .please(),
  );
  t.after(cleanup);
  const committer = async (checkout) => {
    await git(checkout, "commit", "--allow-empty", "-m", "later work");
    return (
      await git(checkout, "log", "-1", "--format=%cn <%ce>")
    ).stdout.trim();
  };

  assert.equal(await committer(integration), "Integ <integ@example.test>");
  assert.equal(await committer(execution), "Work <work@example.test>");
});
