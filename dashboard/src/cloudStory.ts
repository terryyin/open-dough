// What a story needs to run in the cloud, what Start asks of the hosted
// workflow, and how that is worded. Cloud execution always works on a story
// branch: its plan decides Story Branch Mode or no mode at all.
import { planModeDecisions } from "../../Distribution/src/skills/dough-execute-plan/scripts/plan-execution-mode.mjs";
import { hostDescription, type HostIdentity } from "./hostDescription.ts";
import { isCloudSession, type HostSession } from "./hostSession.ts";
import { isCloudRequest, type AgentLaunchRequest } from "./launchRequest.ts";
import type { LaunchWorkflow } from "./launchWorkflow.ts";
import type { WorkEntry } from "./publishedWork.ts";
import { startEligibilityOf } from "./startEligibility.ts";

// Each host's cloud, which runs both tracked workflows from here: its name, the
// site its session opens on when that is not a terminal here, where the
// developer finds its sessions, what becomes of a story branch on origin once
// merged and who deletes it, and whether a start may choose its model and effort.
const clouds: Partial<
  Record<
    HostIdentity,
    {
      readonly name: string;
      readonly site?: string;
      readonly sessions: string;
      readonly mergedBranch: "deleted" | "dashboard-deletes" | "stays";
      readonly takesSettings?: true;
      // Absent means this host's cloud can start execution. False keeps
      // that offer off until the journey exists.
      readonly execution?: false;
    }
  >
> = {
  claude: {
    name: "Claude Code cloud",
    site: "claude.ai",
    sessions: "https://claude.ai/code",
    // Its cloud refuses to delete a branch on origin.
    mergedBranch: "dashboard-deletes",
  },
  codex: {
    name: "Codex Cloud",
    sessions: "Codex Cloud's own history",
    mergedBranch: "deleted",
    takesSettings: true,
  },
  cursor: {
    name: "Grok Build cloud",
    sessions: "https://cursor.com/agents",
    mergedBranch: "stays",
  },
};

export function cloudName(host: HostIdentity): string {
  return clouds[host]?.name ?? `${hostDescription(host).name} cloud`;
}

export function sessionHostName(session: HostSession): string {
  return isCloudSession(session)
    ? cloudName(session.host)
    : hostDescription(session.host).name;
}

export function cloudTakesSettings(host: HostIdentity): boolean {
  return clouds[host]?.takesSettings === true;
}

// Whether this dashboard deletes the merged story branch `host`'s cloud leaves
// on origin (`../server/mergedCloudBranches.ts`).
export function dashboardDeletesMergedBranch(host: HostIdentity): boolean {
  return clouds[host]?.mergedBranch === "dashboard-deletes";
}

// Where the developer finds the hosted sessions of `host`, which nothing here
// can list.
export function cloudSessionsHint(host: HostIdentity, what = "it"): string {
  return `Check ${clouds[host]?.sessions ?? cloudName(host)} for ${what}.`;
}

// What Startup recovery says before **No session started** is confirmed.
export function noSessionAdvice(host: HostIdentity): string {
  return `This dashboard cannot look up ${cloudName(host)} sessions. ${cloudSessionsHint(host, "this one")} Confirm only if you find none: then you can start the story again, and if this start did open a session, a second one costs usage too.`;
}

// What Startup recovery offers for a start that needs reconciliation.
export function recoveryChoices(request: AgentLaunchRequest): string {
  return isCloudRequest(request)
    ? "Recheck it, or confirm that no session started,"
    : "Recheck or continue it";
}

// What a link to a hosted session of `host` says it does. A Grok Build
// cloud agent has no site of its own; its link names the agent.
export function openHostedSessionWords(host: HostIdentity): string {
  if (host === "cursor") return "Open cloud agent";
  return `Open on ${clouds[host]?.site ?? cloudName(host)}`;
}

// What an unknown hosted session says about where to read it. Codex cloud
// still uses the terminal here. Claude names its site. A Grok agent does not.
export function hostedUnknownNote(host: HostIdentity): string {
  if (host === "cursor") return "Read and reply in the cloud agent";
  const site = clouds[host]?.site;
  return site === undefined
    ? "Use the terminal to read and reply"
    : `Read and reply on ${site}`;
}

// Why a terminal is refused for a session that opens only on the web.
export function hostedOnlyRefusal(host: HostIdentity): string {
  const site = clouds[host]?.site;
  return site === undefined
    ? "This session opens only at its saved cloud agent."
    : `This session opens only on ${site}.`;
}

// Why `host` cannot run work in its cloud, or nothing when it can. The
// dialog's offer and the server's admission both ask this.
export function cloudHostRefusal(host: HostIdentity): string | undefined {
  return clouds[host] === undefined
    ? `${hostDescription(host).name} has no cloud this dashboard can start. Nothing was submitted.`
    : undefined;
}

// Whether Start shows this host's cloud checkbox for `workflow`.
export function cloudChoiceOffered(
  host: HostIdentity,
  workflow: LaunchWorkflow,
  executionAllowed: boolean,
): boolean {
  const cloud = clouds[host];
  if (cloud === undefined) return false;
  if (workflow === "refinement") return true;
  return executionAllowed && cloud.execution !== false;
}

// Why execution is withheld for a host whose cloud starts refinement only.
export function cloudExecutionOfferRefusal(
  host: HostIdentity,
  workflow: LaunchWorkflow,
): string | undefined {
  if (workflow !== "execution" || clouds[host]?.execution !== false)
    return undefined;
  return `${cloudName(host)} does not start execution. Nothing was submitted.`;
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
  if (host === "cursor" && workflow !== "execution")
    return {
      description: `${name} uses a hosted checkout. Trunk Mode is not available.`,
      effects: `Start authorizes ${name} to publish one story branch. The dashboard lands that branch when the run finishes. Stop before land or wrap-up. Cloud usage may incur charges.`,
    };
  if (host === "cursor")
    return {
      description: `${name} uses a hosted checkout. Trunk Mode is not available.`,
      effects: `Start authorizes ${name} to publish one Take on a story branch. The dashboard integrates that branch when the run finishes, then the closure wrap-up publishes from that workspace. No pull request. Cloud usage may incur charges.`,
    };
  const site = clouds[host]?.site;
  const afterMerge =
    clouds[host]?.mergedBranch === "deleted"
      ? " and deletes it."
      : ". This dashboard then deletes the merged branch from origin.";
  const receipt =
    host === "codex"
      ? " When supported, Start also authorizes a terminal receipt on the project’s hosted outcome ref."
      : "";
  return {
    description: [
      cloudTakesSettings(host)
        ? `${name} uses a hosted checkout. Model and effort choices come from local ${hostDescription(host).name}.`
        : `${name} uses a hosted checkout and default settings.`,
      ...(site === undefined ? [] : [`The session opens on ${site}.`]),
    ].join(" "),
    effects:
      workflow === "execution"
        ? `Start authorizes ${name} to create a hosted workspace, publish one Take to origin, and publish the work and its closure on a story branch. After the project’s normal checks pass, it merges that branch into ${target} automatically${afterMerge}${receipt} Cloud usage may incur charges.`
        : `Start authorizes ${name} to prepare the story on a preparation branch that stays in its hosted checkout, and to publish Preparing, the finished refinement and its session record to ${target} on origin.${receipt} Cloud usage may incur charges.`,
  };
}
