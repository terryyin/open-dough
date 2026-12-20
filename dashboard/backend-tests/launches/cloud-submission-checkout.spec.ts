// What a cloud submission's checkout holds, and that nothing is submitted
// from one that holds anything else. The whole journey, with the developer's
// unpublished work, is in
// ../../../e2e/launches/agent-launch-cloud-submission.spec.ts; the checkout's
// lifetime is in ./cloud-submission-lifetime.spec.ts.
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { beforeEach, expect, test, vi } from "vitest";
import { syncedReviewRepository } from "../../server/reviewRepositoryStorage.ts";
import { submissionCheckout } from "../../server/submissionCheckout.ts";
import { cloudSubmissionCase, source } from "../support/cloudSubmissionCase.ts";

let machine: Awaited<ReturnType<typeof cloudSubmissionCase>>;
beforeEach(async () => {
  machine = await cloudSubmissionCase();
});

const git = (folder: string, ...args: string[]) =>
  execFileSync("git", args, {
    cwd: folder,
    encoding: "utf8",
    stdio: "pipe",
  }).trim();
const neverEnds = new AbortController().signal;

test("the checkout holds only the pinned revision after the target and other branches moved on", async () => {
  const { origin, pin } = machine;
  const later = await origin.publishRevision({
    message: "Later",
    files: { "later.txt": "later\n" },
  });
  await origin.originGit("branch", "another", later);
  await origin.originGit("tag", "v9", later);
  // The Review repository holds both before the checkout is made.
  const review = await syncedReviewRepository(source, neverEnds, "another");
  await syncedReviewRepository(source, neverEnds);

  const { path: folder } = await submissionCheckout(source, pin, neverEnds);

  expect(git(folder, "for-each-ref", "--format=%(objectname) %(refname)")).toBe(
    `${pin} refs/heads/main\n${pin} refs/remotes/origin/main`,
  );
  expect(git(review, "cat-file", "-t", later)).toBe("commit");
  expect(() => git(folder, "cat-file", "-t", later)).toThrow();
  expect(git(folder, "rev-list", "HEAD")).toBe(
    await origin.originGit("rev-list", pin).then((list) => list.trim()),
  );
});

test("my Git templates, hooks and borrowed objects take no part in the checkout", async () => {
  const { home, pin, inMachine } = machine;
  const template = inMachine("template");
  const hooks = inMachine("hooks");
  const ran = inMachine("hook-ran");
  mkdirSync(template);
  mkdirSync(hooks);
  writeFileSync(path.join(template, "from-template"), "mine\n");
  for (const hook of ["reference-transaction", "post-index-change"]) {
    const file = path.join(hooks, hook);
    writeFileSync(file, `#!/bin/sh\npwd >> '${ran}'\n`);
    chmodSync(file, 0o755);
  }
  const review = await syncedReviewRepository(source, neverEnds);
  const config = path.join(home, ".gitconfig");
  git(home, "config", "--file", config, "init.templateDir", template);
  git(home, "config", "--file", config, "core.hooksPath", hooks);
  vi.stubEnv("GIT_ALTERNATE_OBJECT_DIRECTORIES", path.join(review, "objects"));

  const { path: folder } = await submissionCheckout(source, pin, neverEnds);

  vi.stubEnv("GIT_ALTERNATE_OBJECT_DIRECTORIES", undefined);
  expect(existsSync(ran)).toBe(false);
  expect(readdirSync(path.join(folder, ".git"))).not.toContain("from-template");
  expect(git(folder, "fsck", "--full", "--connectivity-only")).toBe("");
});

test.each([
  ["another branch", "refs", "git update-ref refs/heads/extra HEAD"],
  ["an extra file", "files", "echo mine > left.txt"],
  [
    "an unreachable object",
    "objects",
    "echo mine | git hash-object -w --stdin",
  ],
  [
    "borrowed objects",
    "links to other repositories",
    "echo /elsewhere > .git/objects/info/alternates",
  ],
  ["a reference log", "links to other repositories", "mkdir .git/logs"],
  [
    "a separate push address",
    "origin",
    "git config remote.origin.pushurl /elsewhere",
  ],
])(
  "a checkout with %s is removed and nothing is submitted",
  async (...[, found, spoil]) => {
    machine.installClient("completes");
    machine.afterGit("read-tree", spoil);

    expect(await machine.start().settled).toMatchObject({
      kind: "failed",
      reason: "start-refused",
      explanation: expect.stringContaining(
        `so nothing was submitted. Its ${found} did not match`,
      ) as string,
    });

    expect(machine.submissions()).toEqual([]);
    expect(machine.checkouts()).toEqual([]);
  },
);

test("an unreachable published revision is a definite failure with nothing submitted", async () => {
  machine.installClient("completes");
  writeFileSync(
    path.join(machine.home, ".gitconfig"),
    `[url "${machine.inMachine("gone")}"]\n\tinsteadOf = https://github.com/terryyin/open-dough.git\n`,
  );

  expect(await machine.start().settled).toMatchObject({ kind: "failed" });

  expect(machine.submissions()).toEqual([]);
  expect(machine.checkouts()).toEqual([]);
});
