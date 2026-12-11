// Private origin and installed checkout for real starts; HOME routes its catalog locally.

import { execFile } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  queuedReadyRepository,
  reviewedStorySeed,
  storyA,
  storyPlanPath,
} from "../../../Distribution/tests/support/queued-repository.mjs";
import { commitDeclaredRevision } from "../../../Distribution/tests/support/repository-fixture.mjs";
import type { RevisionFacts } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { readCursorRunnerAddress } from "../../server/hosts/cursor/runnerPaths.ts";
import { runnerEnvironment } from "./cursorRunnerJourney.ts";
import { signal } from "./processGroup.ts";
import { initializeStartOrigin } from "./startOriginInitialization.ts";
import type { ReleasedInstallation } from "./taggedInstallation.ts";
import {
  anotherAgentTakes,
  type DeclaredTake,
  type DeclaredTakenStart,
} from "./startOriginTakes.ts";
import { dashboardDeveloper } from "./startOriginInstallation.ts";
import {
  type StartRepository,
  type StartRevisions,
} from "./startOriginPreparation.ts";
import {
  otherQueuedIdentity,
  queuedIdentity,
  queuedTitle,
} from "./queuedStories.ts";

const exec = promisify(execFile);

export { otherQueuedIdentity, queuedIdentity, queuedTitle };

export type StartOrigin = {
  readonly machine: string;
  readonly origin: string;
  readonly project: string;
  readonly revisions: StartRevisions;
  revision(name: string): string;
  originGit(...args: string[]): Promise<string>;
  takenProfiles(): Promise<Record<string, unknown>[]>;
  takenByAnotherAgent(identity?: string): Promise<string>;
  // Publishes another agent's Take to trunk, with the agent's authorship
  // and developer's committer, then leaves its authored linked worktree
  // at the claim (./startOriginTakes.ts). Answers the published claim.
  publishTake(take: DeclaredTake): Promise<DeclaredTakenStart>;
  // Holds every push on `pre-receive` until released or cleaned.
  holdPushes(): PushHold;
  // Publishes a declared checkout revision onto trunk and returns it.
  publishRevision(revision: RevisionFacts): Promise<string>;
  cleanup(): void;
};

// What every origin fixture provides: the origin, and the description it
// starts with as an option a spec overrides with `test.use`.
export type StartOriginFixtures = {
  origin: StartOrigin;
  originRepository: StartRepository;
};

// The origin fixtures' default description: Stories A and B queued, refined,
// planned and Ready.
export const queuedOriginRepository: [StartRepository, { option: true }] = [
  queuedReadyRepository().please(),
  { option: true },
];

// Stories A and B Ready, with Story A's published plan deciding Trunk Mode.
export const trunkDecidedRepository: StartRepository = queuedReadyRepository({
  files: {
    [`.planning/${storyPlanPath(storyA)}`]:
      "# A plan\n\n## Current decisions\n\n- This plan uses Trunk Mode (`--trunk`).\n\n## Ordered slices\n\nExecute the selected startup story.\n",
  },
}).please();

// Story A's seed edited after its readiness review, keeping the recorded
// assessment bytes.
export const changedReviewRevision: RevisionFacts = {
  message: "Change reviewed content",
  files: {
    ".planning/seeds/A.md": reviewedStorySeed(storyA).replace(
      "Execute A.",
      "Execute A with changed scope after readiness review.",
    ),
  },
};

export type PushHold = {
  isHeld(): boolean;
  // Settles once a push reaches the held hook, so the caller's test timeout
  // alone bounds the wait; rejects once cleanup removes the machine first.
  whenHeld(): Promise<void>;
  release(): void;
};

async function git(cwd: string, ...args: string[]): Promise<string> {
  return (await exec("git", args, { cwd })).stdout;
}

export async function startOrigin(
  description: StartRepository = makeMe.aRepository.please(),
  {
    repository = "terryyin/open-dough",
    projectId = "open-dough",
    host = "claude",
    release,
  }: {
    readonly repository?: string;
    readonly projectId?: string;
    readonly host?: "claude" | "codex" | "cursor";
    // A released installation instead of this run's working-tree skills.
    readonly release?: ReleasedInstallation | undefined;
  } = {},
): Promise<StartOrigin> {
  const machine = mkdtempSync(path.join(tmpdir(), "dough-start-"));
  const origin = path.join(machine, "origin.git");
  const home = path.join(machine, "home");
  const project = path.join(home, "git", projectId);
  let revisions: StartRevisions;
  try {
    revisions = await initializeStartOrigin(
      origin,
      home,
      project,
      repository,
      host === "claude" ? "claude" : "codex",
      description,
      release,
    );
  } catch (error) {
    rmSync(machine, { recursive: true, force: true });
    throw error;
  }
  const originGit = async (...args: string[]) => git(origin, ...args);
  const takenProfiles = async () => {
    const listed = await originGit(
      "ls-tree",
      "--name-only",
      "main",
      ".planning/agents/",
    );
    return Promise.all(
      listed
        .split("\n")
        .filter((file) => file !== "")
        .map(
          async (file) =>
            JSON.parse(await originGit("show", `main:${file}`)) as Record<
              string,
              unknown
            >,
        ),
    );
  };
  const publishRevision = async (revision: RevisionFacts) => {
    await commitDeclaredRevision(project, revision, dashboardDeveloper);
    await git(project, "push", "--quiet", "origin", "main");
    return (await originGit("rev-parse", "main")).trim();
  };
  return {
    machine,
    origin,
    project,
    revisions,
    revision(name) {
      const commit = revisions[name];
      if (commit === undefined)
        throw new Error(`This origin's description names no revision ${name}`);
      return commit;
    },
    originGit,
    takenProfiles,
    holdPushes() {
      const held = path.join(machine, "push-held");
      const released = path.join(machine, "push-released");
      const hook = path.join(origin, "hooks", "pre-receive");
      // Removal also releases the hold: cleanup may remove the marker before
      // the hook polls, and the push must not outlive the run.
      writeFileSync(
        hook,
        `#!/bin/sh\ntouch '${held}'\nwhile [ ! -e '${released}' ] && [ -d '${machine}' ]; do sleep 0.2; done\n[ -e '${released}' ]\n`,
      );
      chmodSync(hook, 0o755);
      return {
        isHeld: () => existsSync(held),
        async whenHeld() {
          while (!existsSync(held)) {
            if (!existsSync(machine))
              throw new Error("The origin was cleaned up before a push held");
            await delay(50);
          }
        },
        release: () => {
          writeFileSync(released, "");
        },
      };
    },
    publishRevision,
    ...anotherAgentTakes({
      machine,
      project,
      host,
      takenProfiles,
      publishRevision,
    }),
    cleanup() {
      // Intermediate dashboard closes retain the runner; the origin owns
      // its exit, not a poll that might miss removal of the directory.
      const pid = readCursorRunnerAddress(home)?.pid;
      try {
        if (
          pid !== undefined &&
          pid !== process.pid &&
          runnerEnvironment(home)["HOME"] === home &&
          readCursorRunnerAddress(home)?.pid === pid
        )
          signal(pid, "SIGTERM");
      } catch {
        // An absent or stale runner is no process this origin may signal.
      }
      rmSync(machine, { recursive: true, force: true });
    },
  };
}

// What origin holds: every ref and the agent profiles on main.
export async function originState(origin: StartOrigin) {
  return {
    refs: await origin.originGit(
      "for-each-ref",
      "--format=%(refname) %(objectname)",
    ),
    profiles: await origin.takenProfiles(),
  };
}
