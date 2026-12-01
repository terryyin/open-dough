import assert from "node:assert/strict";
import { test } from "node:test";
import {
  exec,
  git,
} from "../../src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { agentIdentity } from "../../src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import { makeMe } from "./makeMe.mjs";
import { cli } from "./product-backlog-fixture.mjs";
import { materializeRepository } from "./repository-fixture.mjs";

test("the default repository has one main commit with an empty backlog the CLI reads", async (t) => {
  const { origin, integration, cleanup } = await materializeRepository(
    makeMe.aRepository.please(),
  );
  t.after(cleanup);

  assert.equal(
    (await git(origin, "rev-parse", "--is-bare-repository")).stdout.trim(),
    "true",
  );
  assert.equal(
    (await git(origin, "symbolic-ref", "HEAD")).stdout.trim(),
    "refs/heads/main",
  );
  assert.equal(
    (await git(origin, "rev-list", "--count", "main")).stdout.trim(),
    "1",
  );
  assert.doesNotMatch(
    (await git(origin, "show", "main:.planning/PRODUCT-BACKLOG.md")).stdout,
    /^- /m,
  );
  const { stdout } = await exec(process.execPath, [cli, "identity-evidence"], {
    cwd: integration,
  });
  const backlog = JSON.parse(stdout).sources.find(
    ({ source }) => source === "backlog",
  );
  assert.deepEqual(backlog, {
    source: "backlog",
    path: "PRODUCT-BACKLOG.md",
    read: true,
    highest: null,
  });
});

test("a workspace suffix is committed on its branch beside an origin that holds only the trunk", async (t) => {
  const developer = { name: "Workspace Developer", email: "dev@example.test" };
  const author = { name: "Suffix Author", email: "author@example.test" };
  const {
    origin,
    integration,
    execution,
    trunkSha,
    candidateSha,
    revisions,
    cleanup,
  } = await materializeRepository(
    makeMe.aRepository
      .withTrunkBranch("trunk")
      .withRevision("start", { files: { "trunk.txt": "base\n" } })
      .withWorkspace("exec/story", { from: "start" })
      .withUnpublishedRevision("increment", {
        files: { "increment.txt": "increment\n" },
        remove: ["trunk.txt"],
        message: "verified increment",
        author,
        committer: developer,
      })
      .please(),
  );
  t.after(cleanup);
  const read = async (checkout, ...args) =>
    (await git(checkout, ...args)).stdout.trim();

  assert.equal(revisions.start, trunkSha);
  assert.equal(revisions.increment, candidateSha);
  assert.equal(await read(origin, "rev-parse", "refs/heads/trunk"), trunkSha);
  assert.equal(
    await read(origin, "for-each-ref", "--format=%(refname)"),
    "refs/heads/trunk",
  );
  assert.equal(await read(integration, "rev-parse", "HEAD"), trunkSha);
  assert.equal(await read(execution, "branch", "--show-current"), "exec/story");
  assert.equal(await read(execution, "rev-parse", "HEAD"), candidateSha);
  assert.equal(await read(execution, "rev-parse", "HEAD^"), trunkSha);
  assert.equal(
    await read(execution, "log", "-1", "--format=%an <%ae>|%cn <%ce>|%s"),
    "Suffix Author <author@example.test>|Workspace Developer <dev@example.test>|verified increment",
  );
  assert.equal(
    await read(execution, "diff", "--name-status", "HEAD^", "HEAD"),
    "A\tincrement.txt\nD\ttrunk.txt",
  );
  await assert.rejects(git(origin, "cat-file", "-e", candidateSha));
});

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

test("a declared executable is published with the executable mode and other files are not", async (t) => {
  const { origin, cleanup } = await materializeRepository(
    makeMe.aRepository
      .withRevision("project", {
        files: { wrapper: "#!/bin/sh\n", "notes.txt": "notes\n" },
        executables: ["wrapper"],
      })
      .please(),
  );
  t.after(cleanup);

  const modes = (
    await git(origin, "ls-tree", "main", "wrapper", "notes.txt")
  ).stdout
    .trim()
    .split("\n")
    .map((line) => {
      const [mode, , , path] = line.split(/\s+/);
      return [mode, path];
    });
  assert.deepEqual(modes, [
    ["100644", "notes.txt"],
    ["100755", "wrapper"],
  ]);
});

test("a first revision states no backlog with backlog: null, or the backlog bytes it publishes", async (t) => {
  const bytes = "# Product Backlog\n\nStated bytes.\n";
  const withoutBacklog = await materializeRepository(
    makeMe.aRepository
      .withRevision("bare", { backlog: null, files: { "trunk.txt": "base\n" } })
      .please(),
  );
  t.after(withoutBacklog.cleanup);
  const withBytes = await materializeRepository(
    makeMe.aRepository
      .withRevision("stated", {
        files: { ".planning/PRODUCT-BACKLOG.md": bytes },
      })
      .please(),
  );
  t.after(withBytes.cleanup);

  assert.equal(
    (await git(withoutBacklog.origin, "ls-tree", "-r", "--name-only", "main"))
      .stdout,
    "trunk.txt\n",
  );
  assert.equal(
    (await git(withBytes.origin, "show", "main:.planning/PRODUCT-BACKLOG.md"))
      .stdout,
    bytes,
  );
});

test("declared branch heads, the trunk at an earlier revision and a head off its history included, reach every copy's origin", async (t) => {
  const description = makeMe.aRepository
    .withRevision("trunk")
    .withRevision("story", { files: { "story.txt": "story\n" } })
    .withRevision("rewritten", { parents: ["trunk"] })
    .withBranch("main", "trunk")
    .withBranch("story/one", "story")
    .please();
  const heads = async (/** @type {string} */ origin) =>
    (
      await git(origin, "for-each-ref", "--format=%(refname) %(objectname)")
    ).stdout.trim();

  const copies = [
    await materializeRepository(description),
    await materializeRepository(description),
  ];
  for (const { origin, integration, revisions, cleanup } of copies) {
    t.after(cleanup);

    assert.equal(
      await heads(origin),
      [
        `refs/heads/main ${revisions.trunk}`,
        `refs/heads/story/one ${revisions.story}`,
      ].join("\n"),
    );
    assert.equal(
      (await git(integration, "rev-parse", "HEAD")).stdout.trim(),
      revisions.rewritten,
    );
  }
});

test("a branch head names a declared revision", () => {
  assert.throws(
    () =>
      makeMe.aRepository
        .withRevision("trunk")
        // @ts-expect-error the revision is not declared
        .withBranch("story/one", "missing"),
    /Branch story\/one names unknown revision missing/,
  );
});
