// The installed execution command and its start and session formatters, shared
// by story starts and unattached starts. The caller owns the arguments for its
// workflow.

import type {
  AgentLaunchRequest,
  EstablishedSession,
  EstablishedStart,
  StoryLaunchRequest,
} from "../src/agentLaunch.ts";
import { installedSkillPath } from "./launchHosts.ts";
import type { LocalFolder } from "./localFolder.ts";
import { callStartCommand, type StartCall } from "./startCommand.ts";
import { installedExports, isFile } from "./startLaunch.ts";
import { shipsSessionPolicy } from "./startPolicy.ts";
import { readStartResult, type StartResult } from "./startResult.ts";

const executePlanSkill = "dough-execute-plan";
const startScript = "execution-start.mjs";
const formatterScript = "established-start.mjs";
const sessionFormatterScript = "established-session.mjs";
const planModeScript = "plan-execution-mode.mjs";

// A script the selected host's installed execution skill ships.
export const executePlanScript = (
  project: LocalFolder,
  host: StoryLaunchRequest["host"],
  name: string,
) => installedSkillPath(host, project, executePlanSkill, "scripts", name);

// Whether the installation ships the shared start command.
export const shipsStartScript = (
  project: LocalFolder,
  host: StoryLaunchRequest["host"],
) => isFile(executePlanScript(project, host, startScript));

// Whether the installation's start selects a queued story's mode from its
// published plan (`--mode plan`), reporting the concrete mode it accepted.
export const selectsPlanMode = (
  project: LocalFolder,
  host: StoryLaunchRequest["host"],
) => isFile(executePlanScript(project, host, planModeScript));

// The installed start command's result for these arguments.
export async function runStartScript(
  args: readonly string[],
  project: LocalFolder,
  host: StoryLaunchRequest["host"],
  start: StartCall = {},
  env?: NodeJS.ProcessEnv,
): Promise<StartResult> {
  const output = await callStartCommand(
    start,
    executePlanScript(project, host, startScript),
    args,
    project,
    "start",
    env,
  );
  // A command that could not run leaves no result to read. Execution start
  // still reads stdout only; stderr is not part of its refusal wording.
  return output === undefined
    ? { kind: "unreadable" }
    : readStartResult(output.stdout);
}

// Whether the project's installed skill can continue from a start: it ships
// the start command and formatter, shared by admission and machine reads.
export async function establishesStart(
  project: LocalFolder,
  host: StoryLaunchRequest["host"],
): Promise<boolean> {
  return (
    (await shipsStartScript(project, host)) &&
    (await isFile(executePlanScript(project, host, formatterScript)))
  );
}

// The handoff is written by the selected installation's own formatter.
export async function formattedStart(
  project: LocalFolder,
  start: EstablishedStart,
  host: StoryLaunchRequest["host"],
): Promise<string> {
  const formatter = await installedExports<{
    formatEstablishedStart: (start: EstablishedStart) => string;
  }>(executePlanScript(project, host, formatterScript));
  return formatter.formatEstablishedStart(start);
}

// Whether the project's installed skill can establish an unattached session:
// it ships the start command, the session policy and the session formatter.
export async function establishesUnattached(
  project: LocalFolder,
  host: AgentLaunchRequest["host"],
): Promise<boolean> {
  const shipped = await Promise.all([
    shipsStartScript(project, host),
    shipsSessionPolicy(project, host),
    isFile(executePlanScript(project, host, sessionFormatterScript)),
  ]);
  return shipped.every(Boolean);
}

// The block is written by the selected installation's own formatter, read
// anew when the skill was updated while the server runs.
export async function formattedSession(
  project: LocalFolder,
  session: EstablishedSession,
  host: AgentLaunchRequest["host"],
): Promise<string> {
  const formatter = await installedExports<{
    formatEstablishedSession: (session: EstablishedSession) => string;
  }>(executePlanScript(project, host, sessionFormatterScript));
  return formatter.formatEstablishedSession(session);
}
