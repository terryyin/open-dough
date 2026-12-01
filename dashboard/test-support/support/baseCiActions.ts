// Fake GitHub answers for base-CI judgment: Actions workflow lookup and push
// runs of the selected check, and the naming of a judgment's calls among
// those served.
// `../committedOrigin.ts` and `./publishedRepository.ts` share these so the
// default passing head and journey overrides stay one rule.

import { apiRun } from "../../../Distribution/tests/skills/dough-execute-plan/github-actions-api-test-fixtures.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { observedRunForApi } from "../../../Distribution/tests/support/ciRunTestData.mjs";
import type { OriginAnswer } from "../originAnswers.ts";
import type { GhCall } from "./fakeGitHub.ts";
import { isActionsRequest } from "./ghActionsRequest.ts";

// Observed GitHub run facts (`apiRun` / MakeMe `aCiRun`). Compatibility `id`
// mirrors `databaseId` while unconverted consumers still read it. Reuse may
// also state workflow/repository ownership for the shared encoder.
export type CiRunAnswer = {
  readonly headSha: string;
  readonly databaseId?: number;
  readonly id?: number;
  readonly attempt?: number;
  readonly headBranch?: string;
  readonly event?: string;
  readonly conclusion?:
    "success" | "failure" | "cancelled" | "timed_out" | "skipped" | null;
  readonly status?: "completed" | "in_progress" | "queued";
  readonly url?: string;
  readonly createdAt?: string;
  readonly startedAt?: string;
  readonly completedAt?: string;
  readonly workflowId?: number;
  readonly headRepository?: { readonly full_name: string };
};

export function actionsWorkflowAnswer(
  path = ".github/workflows/ci.yml",
): OriginAnswer {
  return {
    status: 200,
    contentType: "application/json; charset=utf-8",
    body: JSON.stringify({ id: 7001, name: "CI", state: "active", path }),
  };
}

export function actionsRunsAnswer(
  runs: readonly CiRunAnswer[],
  branch = "main",
): OriginAnswer {
  return {
    status: 200,
    contentType: "application/json; charset=utf-8",
    body: JSON.stringify({
      workflow_runs: runs.map((run, index) =>
        apiRun(observedRunForApi(run, branch, index)),
      ),
    }),
  };
}

// Passing Actions for a published head so execution-start journeys are not
// asked about base CI unless a test overrides with `actionsForRuns`.
export function passingActionsAnswer(
  kind: "actions-workflow" | "actions-runs",
  headSha: string,
  branch = "main",
): OriginAnswer {
  if (kind === "actions-workflow") return actionsWorkflowAnswer();
  return actionsRunsAnswer(
    [makeMe.aCiRun.with({ headSha, conclusion: "success" }).please()],
    branch,
  );
}

// Default Actions answers for a published head so execution starts are not
// asked about base CI unless a journey overrides.
export function defaultPassingBaseCi(
  request: { readonly kind: string },
  headSha: string | undefined,
  branch = "main",
): OriginAnswer | undefined {
  if (headSha === undefined || headSha === "") return undefined;
  if (request.kind === "actions-workflow" || request.kind === "actions-runs") {
    return passingActionsAnswer(request.kind, headSha, branch);
  }
  return undefined;
}

export function actionsForRuns(
  runs: readonly CiRunAnswer[],
  branch = "main",
): (argv: readonly string[]) => OriginAnswer | undefined {
  return (argv) => {
    const route = argv.find((argument) => argument.startsWith("repos/")) ?? "";
    if (/\/actions\/workflows\/[^/?]+$/.test(route)) {
      return actionsWorkflowAnswer();
    }
    if (/\/actions\/workflows\/[^/]+\/runs(?:\?|$)/.test(route)) {
      return actionsRunsAnswer(runs, branch);
    }
    return undefined;
  };
}

// Answers the judgment's calls a journey serves itself; undefined leaves a
// call to the repository's other answers.
export type CiAnswerer = (
  call: GhCall,
) => OriginAnswer | Promise<OriginAnswer> | undefined;

// The calls a judgment asks: the selected check's Actions workflow and runs;
// and the Actions calls of the shown run's CI proof read.
export function isCiJudgmentCall({ request }: GhCall): boolean {
  return isActionsRequest(request);
}

// The judgment's GitHub calls among `calls`, each named by the branch asked:
// a ref read by name, a runs listing by its branch, and the workflow lookup.
export function branchJudgmentCalls(calls: readonly GhCall[]): string[] {
  return calls
    .flatMap(({ request }) => {
      if (request.kind === "actions-workflow") return [request.kind];
      if (request.kind === "actions-runs")
        return [`actions-runs ${request.branch}`];
      if (request.kind === "ref") return [`ref ${request.ref}`];
      return request.kind === "branch" ? [`branch ${request.branch}`] : [];
    })
    .sort();
}
