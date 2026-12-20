// What a hosted execution does after its Take, through the commands its own
// clone installs: publish on its story branch, integrate that branch into
// main, read the accepted revision's CI, and retire the branch.
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { commitDeclaredRevision } from "../../Distribution/tests/support/repository-fixture.mjs";
import type { RevisionFacts } from "../../Distribution/tests/support/repositoryTestData.mjs";
import { completionCi } from "../../dashboard/test-support/support/completionCi.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";
import {
  hostSignal,
  hostedBranch,
  hostedClone,
  hostedWorkspace,
} from "./cloudHostedStart.ts";

// Refuses, on origin, each push `refuses` matches until allowed again.
export function refusePushes(origin: StartOrigin, refuses: string) {
  const hook = path.join(origin.origin, "hooks", "pre-receive");
  mkdirSync(path.dirname(hook), { recursive: true });
  writeFileSync(
    hook,
    `#!/bin/sh\nwhile read -r old new ref; do case "$new $ref" in ${refuses}) echo refused >&2; exit 1 ;; esac; done\n`,
  );
  chmodSync(hook, 0o755);
  return {
    allow: () => {
      rmSync(hook);
    },
  };
}
export const ontoMain = '*" refs/heads/main"';
export const deletingABranch = "0000000000000000000000000000000000000000*";

export const mainOf = async (origin: StartOrigin) =>
  (await origin.originGit("rev-parse", "main")).trim();

export function hostedDelivery(home: string, origin: StartOrigin) {
  const workspace = hostedWorkspace(home);
  const ownHome = path.join(home, "hosted-home");
  mkdirSync(ownHome);
  const hosted = (env: NodeJS.ProcessEnv = process.env) => ({
    ...env,
    HOME: ownHome,
    ...hostSignal,
  });
  const run = (
    skill: string,
    script: string,
    args: readonly string[],
    env = hosted(),
  ) => {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [
        path.join(
          hostedClone(home),
          ".agents/skills",
          skill,
          "scripts",
          script,
        ),
        ...args,
      ],
      { cwd: hostedClone(home), encoding: "utf8", env },
    );
    const printed = stdout.trim().replace(/^CI_OBSERVER(_RESULT)? /, "");
    if (printed === "") throw new Error(`${script} printed nothing: ${stderr}`);
    return { ok: status === 0, result: JSON.parse(printed) as unknown };
  };
  return {
    // Publishes `revision` on the story branch alone and answers its commit.
    async publish(revision: RevisionFacts) {
      await commitDeclaredRevision(workspace, revision, {
        name: "Cloud Developer",
        email: "cloud@example.test",
      });
      git(workspace, "push", "--quiet", "origin", `HEAD:${hostedBranch}`);
      return git(workspace, "rev-parse", "HEAD");
    },
    integrate: (publishedTip: string) =>
      run("dough-execute-plan", "history-preserving-publication.mjs", [
        "integrate",
        "--workspace",
        workspace,
        "--published-tip",
        publishedTip,
        "--branch",
        hostedBranch,
        "--target-ref",
        "refs/heads/main",
      ]),
    // The completion receipt of the shared CI observer for `accepted`.
    async acceptedCi(before: string, accepted: string) {
      const ci = completionCi(origin.machine, [before, accepted]);
      const mailbox = (...args: string[]) =>
        run("dough-execute-plan", "ci-mailbox.mjs", args, hosted(ci.env))
          .result;
      const { directory } = mailbox(
        "start",
        "--execution",
        "terryyin/open-dough",
        "main",
      ) as { directory: string };
      try {
        mailbox("register-push", directory, accepted);
        ci.release();
        return mailbox("complete-revision", directory, accepted);
      } finally {
        if (!existsSync(path.join(directory, "result.json")))
          mailbox("stop", directory);
        await ci.endRequests();
      }
    },
    retire: (identity: string, integrated: string) =>
      run("dough-land", "worktree-retirement.mjs", [
        "retire",
        "--repository",
        path.join(hostedClone(home), ".git"),
        "--worktree",
        workspace,
        "--branch",
        hostedBranch,
        "--remote",
        "origin",
        "--target-ref",
        "refs/heads/main",
        "--identity",
        identity,
        "--created-for-work",
        "--remote-branch",
        hostedBranch,
        "--contained",
        integrated,
      ]),
  };
}
