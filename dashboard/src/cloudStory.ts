// A hosted execution needs the same readiness and dependencies as a normal
// start, plus an affirmative Trunk Mode decision in the associated plan.
import { planExecutionMode } from "../../Distribution/src/skills/dough-execute-plan/scripts/plan-execution-mode.mjs";
import type { LaunchWorkflow } from "./launchWorkflow.ts";
import type { WorkEntry } from "./publishedWork.ts";
import { startEligibilityOf } from "./startEligibility.ts";

export function cloudExecutionEligible(
  facts: Pick<WorkEntry, "preparation" | "dependencies">,
  plan: string | undefined,
): boolean {
  return (
    plan !== undefined &&
    planExecutionMode(plan) === "trunk" &&
    startEligibilityOf(facts).status === "eligible"
  );
}

export function cloudFlags(workflow: LaunchWorkflow) {
  return workflow === "execution" ? ["--trunk"] : [];
}

export function cloudEffects(workflow: LaunchWorkflow) {
  return workflow === "execution"
    ? "Start authorizes Codex Cloud to create a hosted workspace, publish one Take to origin, execute in Trunk Mode and publish delivery and wrap-up to origin. When supported, it also authorizes a terminal receipt on the project's hosted outcome ref. Cloud usage may incur charges."
    : "Start authorizes Codex Cloud to publish Preparing, the refinement and its release to origin, and a terminal receipt on the project's hosted outcome ref when supported. Cloud usage may incur charges.";
}
