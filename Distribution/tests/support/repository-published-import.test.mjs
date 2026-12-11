import assert from "node:assert/strict";
import { test } from "node:test";
import { git } from "../../src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { makeMe } from "./makeMe.mjs";
import {
  materializeLocalCheckout,
  materializeRepository,
} from "./repository-fixture.mjs";

const read = async (checkout, ...args) =>
  (await git(checkout, ...args)).stdout.trim();

test("the published history and an ordinary Git checkout have identical fixed commits, first-parent trees, identities, modes and tags", async (t) => {
  const author = {
    name: "Déveloper",
    email: "author@example.test",
    date: "2026-01-01T10:00:00+08:00",
  };
  const committer = {
    name: "Recorder",
    email: "recorder@example.test",
    date: "2026-01-02T10:00:00Z",
  };
  const description = makeMe.aRepository
    .withRevision("base", {
      files: {
        "run me": "#!/bin/sh\n",
        "mémo.txt": Buffer.from([0, 1, 255]),
      },
      executables: ["run me"],
      tags: ["first"],
      author,
      committer,
      message: "base\n\nretain its paragraph\n",
    })
    .withRevision("left", {
      files: { "run me": "#!/bin/sh\necho left\n" },
      author,
      committer,
    })
    .withRevision("right", {
      parents: ["base"],
      remove: ["run me"],
      author,
      committer,
    })
    .withRevision("merge", {
      parents: ["right", "left"],
      files: { "run me": "not executable now\n" },
      author,
      committer,
      release: makeMe.aRelease
        .with({
          version: "0.1.10",
          taggedAt: "2026-01-03T10:00:00+08:00",
          payload: { "dough-example/SKILL.md": "example\n" },
        })
        .please(),
    })
    .please();
  const published = await materializeRepository(description);
  t.after(published.cleanup);
  const local = await materializeLocalCheckout(t, description);

  assert.deepEqual(published.revisions, local.revisions);
  const tags = [
    "for-each-ref",
    "--format=%(refname) %(objectname)",
    "refs/tags",
  ];
  assert.equal(
    await read(published.origin, ...tags),
    await read(local.integration, ...tags),
  );
  assert.equal(await read(published.integration, "status", "--porcelain"), "");
});

test("a published history with ignore rules leaves a declared ignored file out of the committed tree", async (t) => {
  const fixture = await materializeRepository(
    makeMe.aRepository
      .withRevision("base", {
        files: {
          ".gitignore": "private.txt\n",
          "private.txt": "not published\n",
          "public.txt": "published\n",
        },
      })
      .please(),
  );
  t.after(fixture.cleanup);

  const files = await read(
    fixture.origin,
    "ls-tree",
    "-r",
    "--name-only",
    "HEAD",
  );
  assert.ok(files.split("\n").includes("public.txt"));
  assert.ok(!files.split("\n").includes("private.txt"));
});

test("an abandoned untagged revision remains in the integration checkout but does not reach the bare origin", async (t) => {
  const fixture = await materializeRepository(
    makeMe.aRepository
      .withRevision("base")
      .withRevision("abandoned", { files: { "abandoned.txt": "local only\n" } })
      .withRevision("replacement", { parents: ["base"] })
      .please(),
  );
  t.after(fixture.cleanup);

  assert.equal(
    await read(
      fixture.integration,
      "show",
      `${fixture.revisions.abandoned}:abandoned.txt`,
    ),
    "local only",
  );
  await assert.rejects(
    git(fixture.origin, "cat-file", "-e", fixture.revisions.abandoned),
  );
});
