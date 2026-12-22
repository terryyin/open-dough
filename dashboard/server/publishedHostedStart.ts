// Whether the published project itself ships the hosted start a cloud session
// runs: a cloud host clones the pinned revision, so the developer's own
// installation says nothing about it.
import type { StoryLaunchRequest } from "../src/launchRequest.ts";
import { installedSkillPath } from "./launchHosts.ts";
import { isMissingPinnedRecord } from "./localPinnedRecords.ts";

const executePlan = "dough-execute-plan";
const refinement = "dough-story-refinement";

// Each workflow's start command, its hosted adapter and the shared support.
const hostedStartScripts = {
  execution: [
    [executePlan, "execution-start.mjs"],
    [executePlan, "execution-hosted-start.mjs"],
    [executePlan, "hosted-start.mjs"],
  ],
  refinement: [
    [refinement, "preparation-assignment.mjs"],
    [refinement, "preparation-hosted-start.mjs"],
    [executePlan, "hosted-start.mjs"],
  ],
} as const;

// `read` reads repository paths at the pinned revision.
export async function publishesHostedStart(
  { host, workflow }: Pick<StoryLaunchRequest, "host" | "workflow">,
  read: (path: string) => Promise<string>,
): Promise<boolean> {
  const repository = { path: "", shown: "" };
  const shipped = await Promise.all(
    hostedStartScripts[workflow].map(async ([skill, script]) => {
      try {
        await read(
          installedSkillPath(host, repository, skill, "scripts", script),
        );
        return true;
      } catch (error) {
        if (isMissingPinnedRecord(error)) return false;
        throw error;
      }
    }),
  );
  return shipped.every(Boolean);
}
