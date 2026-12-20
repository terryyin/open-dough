// Claude Code's exact first input, local or hosted.
import {
  launchArguments,
  launchWorkflows,
  type RecordedLaunchRequest,
} from "../../../src/agentLaunch.ts";
import { skillInvocation } from "../../../src/hostDescription.ts";
import { developerPart } from "../../../src/launchAttachments.ts";
import { reportingInstruction } from "../../reportingInstruction.ts";
import { unattachedInput } from "../../unattachedInput.ts";

export const missingClaude =
  "Claude Code (`claude`) was not found on this machine. Install it to start a session.";

// The workflow's skill on the work item's identity, its policy's flags and the
// options selected (`launchArguments`), then the established start or cloud
// instruction, reporting context and developer part, each after a blank line.
// An unattached session's first input is the hosts' shared one
// (`../../unattachedInput.ts`); a blank session has no instruction.
export function claudeInstruction(
  request: RecordedLaunchRequest,
  handoff: string | undefined,
): string | undefined {
  if (request.workflow === "ad-hoc") {
    return unattachedInput(request, handoff);
  }
  const own = developerPart(request);
  const skill = [
    skillInvocation("claude", launchWorkflows[request.workflow].skill),
    ...launchArguments(request),
  ].join(" ");
  return [skill, handoff, reportingInstruction(request), own]
    .filter((part) => part !== undefined && part !== "")
    .join("\n\n");
}
