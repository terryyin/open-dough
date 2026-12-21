// What a hosted execution does after its Take, through the commands its own
// clone installs: publish on its story branch, integrate that branch into
// main, read the accepted revision's CI, and retire the branch.
import {
  chmodSync,
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import {
  completionRevision,
  storyA,
  storyB,
  storyPlanPath,
} from "../../Distribution/tests/support/queued-repository.mjs";
import type { RevisionFacts } from "../../Distribution/tests/support/repositoryTestData.mjs";
import { completionCi } from "../../dashboard/test-support/support/completionCi.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { dashboardDeveloper } from "../../dashboard/test-support/support/startOriginInstallation.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";
import {
  commitHosted,
  hostedBranch,
  hostedClone,
  hostedAgent,
  hostedCommands,
  hostedWorkspace,
  type HostedHost,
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

export function hostedDelivery(
  home: string,
  origin: StartOrigin,
  host: HostedHost = "codex",
) {
  const workspace = hostedWorkspace(home);
  const { hosted, run } = hostedCommands(home, host);
  // Publishes `revision` on the story branch alone and answers its commit.
  const publish = async (revision: RevisionFacts) => {
    await commitHosted(home, revision);
    git(workspace, "push", "--quiet", "origin", `HEAD:${hostedBranch}`);
    return git(workspace, "rev-parse", "HEAD");
  };
  return {
    // Publishes Story A's work, then its Take's agent's closure of it, on the
    // story branch alone and answers the closure's commit.
    async publishWorkAndClosure() {
      const agent = await hostedAgent(origin);
      await publish({
        message: "Deliver the reading room",
        files: { "product.txt": "Delivered in the cloud\n" },
      });
      const completion = completionRevision({
        story: storyA,
        queued: [storyB],
        agent,
        host,
        developer: dashboardDeveloper.name,
        completedAt: new Date().toISOString(),
      });
      return publish({
        ...completion,
        remove: [
          ...(completion.remove ?? []),
          ".planning/seeds/A.md",
          `.planning/${storyPlanPath(storyA)}`,
        ],
      });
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
