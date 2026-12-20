// What a story needs to run in the cloud, what Start asks of the hosted
// workflow, and how that is worded. Cloud execution always works on a story
// branch: its plan decides Story Branch Mode or no mode at all.
import { planModeDecisions } from "../../Distribution/src/skills/dough-execute-plan/scripts/plan-execution-mode.mjs";
import type { LaunchWorkflow } from "./launchWorkflow.ts";
import type { WorkEntry } from "./publishedWork.ts";
import { startEligibilityOf } from "./startEligibility.ts";

// Why a story cannot be executed in the cloud, or nothing when it can. The
// plan's mode comes first: revising a plan can also outdate its assessment.
export function cloudExecutionRefusal(
  facts: Pick<WorkEntry, "preparation" | "dependencies">,
  plan: string | undefined,
): string | undefined {
  if (plan === undefined)
    return "Cloud execution needs the story's published plan, and none was found.";
  const decisions = planModeDecisions(plan);
  if (decisions.length > 1)
    return "Cloud execution needs one mode, but the story's plan decides both Trunk Mode and Story Branch Mode.";
  if (decisions.includes("trunk"))
    return "Cloud execution always uses a story branch, but the story's plan decides Trunk Mode.";
  const { status, blockers } = startEligibilityOf(facts);
  if (status === "eligible") return undefined;
  if (blockers.some(({ kind }) => kind === "dependency"))
    return "Cloud execution cannot start while a dependency blocks the story.";
  const gap = blockers.find((blocker) => blocker.kind === "gap");
  return gap === undefined
    ? "Cloud execution needs a Ready story, and this story is not Ready."
    : `Cloud execution could not verify the story. ${gap.problem}`;
}

export function cloudFlags(workflow: LaunchWorkflow) {
  return workflow === "execution" ? ["--mode", "story-branch"] : [];
}

export function cloudEffects(workflow: LaunchWorkflow, target: string) {
  return workflow === "execution"
    ? `Start authorizes Codex Cloud to create a hosted workspace, publish one Take to origin, and publish the work and its closure on a story branch. After the project’s normal checks pass, it merges that branch into ${target} automatically and deletes it. Cloud usage may incur charges.`
    : "Start authorizes Codex Cloud to publish Preparing, the refinement and its release to origin. Cloud usage may incur charges.";
}
