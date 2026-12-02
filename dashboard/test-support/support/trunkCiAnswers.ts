// A published trunk's CI as the launch's base-CI rule judges it
// (../../server/baseCiJudgment.ts): its history, workflow and runs as served
// answers, and the judgment's observed GitHub calls. Page-free, for browser
// journeys (../intentCiStatusPage.ts) and Backend boundary specs alike.

import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { OriginAnswer } from "../originAnswers.ts";
import { backlogPath } from "../publishedOriginBasics.ts";
import {
  actionsRunsAnswer,
  actionsWorkflowAnswer,
  type CiAnswerer,
  type CiRunAnswer,
} from "./baseCiActions.ts";
import type { GhCall } from "./fakeGitHub.ts";
import {
  ancestorRevisions,
  fixtureCommitter,
  type TrunkAncestry,
} from "./publishedOrigin.ts";

// The judged trunk's published history below its head, oldest first; a
// trunk published with it (../committedFiles.ts) holds these commits.
export const trunkCiAncestry: TrunkAncestry = {
  ancestors: ["Add login\n\nBody text", "Update docs"],
  headMessage: "Plan the next story",
};
const ancestorShas = ancestorRevisions(trunkCiAncestry);
export const judged: string = ancestorShas[0] ?? "";
export const runUrl = "https://ci.invalid/runs/41";

export function trunkCiHistory() {
  const [login, docs] = trunkCiAncestry.ancestors as [string, string];
  return makeMe.aRepository
    .withCheckoutIdentity(fixtureCommitter)
    .withRevision("login", { backlog: null, message: login })
    .withRevision("docs", { message: docs })
    .withRevision("published", {
      message: trunkCiAncestry.headMessage,
      files: { [backlogPath]: "" },
    });
}

// CI answers for a published trunk: the workflow and the runs `runs()` lists
// now (or the answer it gives instead).
export function trunkCi(
  runs: () => readonly CiRunAnswer[] | OriginAnswer,
): CiAnswerer {
  return ({ request }) => {
    if (request.kind === "actions-workflow") return actionsWorkflowAnswer();
    if (request.kind === "actions-runs") {
      const listed = runs();
      return Array.isArray(listed)
        ? actionsRunsAnswer(listed as readonly CiRunAnswer[])
        : (listed as OriginAnswer);
    }
    return undefined;
  };
}

// The judgment's GitHub calls among those observed: Actions calls and the
// trunk's history listing by name.
export function judgmentCalls(calls: readonly GhCall[]): string[] {
  return calls
    .flatMap(({ request }) =>
      request.kind.startsWith("actions-")
        ? [request.kind]
        : request.kind === "commit-list" && request.revision === "main"
          ? [`commit-list ${request.revision}`]
          : [],
    )
    .sort();
}
