// What a story needs to run in the cloud, what Start asks of the hosted
// workflow, and how that is worded. Cloud execution always works on a story
// branch: its plan decides Story Branch Mode or no mode at all.
import { planModeDecisions } from "../../Distribution/src/skills/dough-execute-plan/scripts/plan-execution-mode.mjs";
import { hostDescription, type HostIdentity } from "./hostDescription.ts";
import type { LaunchWorkflow } from "./launchWorkflow.ts";
import type { WorkEntry } from "./publishedWork.ts";
import { startEligibilityOf } from "./startEligibility.ts";

// Each host's cloud, which runs both tracked workflows from here: its name, the
// site its session opens on when that is not a terminal here, and whether a
// start may choose its model and effort.
const clouds: Partial<
  Record<
    HostIdentity,
    {
      readonly name: string;
      readonly site?: string;
      readonly takesSettings?: true;
    }
  >
> = {
  claude: { name: "Claude Code cloud", site: "claude.ai" },
  codex: { name: "Codex Cloud", takesSettings: true },
};

export function cloudName(host: HostIdentity): string {
  return clouds[host]?.name ?? `${hostDescription(host).name} cloud`;
}

export function cloudTakesSettings(host: HostIdentity): boolean {
  return clouds[host]?.takesSettings === true;
}

// What a link to a hosted session of `host` says it does.
export function openHostedSessionWords(host: HostIdentity): string {
  return `Open on ${clouds[host]?.site ?? cloudName(host)}`;
}

// Why `host` cannot run work in its cloud, or nothing when it can. The
// dialog's offer and the server's admission both ask this.
export function cloudHostRefusal(host: HostIdentity): string | undefined {
  return clouds[host] === undefined
    ? `${hostDescription(host).name} has no cloud this dashboard can start. Nothing was submitted.`
    : undefined;
}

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

// What Start says before `host` runs `workflow` in its cloud.
export function cloudWords(
  host: HostIdentity,
  workflow: LaunchWorkflow,
  target: string,
) {
  const name = cloudName(host);
  const site = clouds[host]?.site;
  return {
    description: [
      cloudTakesSettings(host)
        ? `${name} uses a hosted checkout. Model and effort choices come from local ${hostDescription(host).name}.`
        : `${name} uses a hosted checkout and default settings.`,
      ...(site === undefined ? [] : [`The session opens on ${site}.`]),
    ].join(" "),
    effects:
      workflow === "execution"
        ? `Start authorizes ${name} to create a hosted workspace, publish one Take to origin, and publish the work and its closure on a story branch. After the project’s normal checks pass, it merges that branch into ${target} automatically and deletes it. Cloud usage may incur charges.`
        : `Start authorizes ${name} to publish Preparing, the refinement and its release to origin. Cloud usage may incur charges.`,
  };
}
