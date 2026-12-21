// Claude Code's exact first input, local or hosted.
import {
  storyCommand,
  type RecordedLaunchRequest,
} from "../../../src/agentLaunch.ts";
import { developerPart } from "../../../src/launchAttachments.ts";
import { reportingInstruction } from "../../reportingInstruction.ts";
import { unattachedInput } from "../../unattachedInput.ts";

export const missingClaude =
  "Claude Code (`claude`) was not found on this machine. Install it to start a session.";

// The story's command line (`storyCommand`), then the established start or
// cloud instruction, reporting context and developer part, each after a blank
// line.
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
  const skill = storyCommand("claude", request);
  return [skill, handoff, reportingInstruction(request), own]
    .filter((part) => part !== undefined && part !== "")
    .join("\n\n");
}
