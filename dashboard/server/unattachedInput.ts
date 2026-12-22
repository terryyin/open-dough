// An unattached session's first input, the same on every host: the block of
// the session its launch established, the reporting context, then the
// developer's part (typed text and any attached-images path list). A launch
// that established none sends the developer's part first, its reporting
// context after, then the Taken story it was admitted under; nothing at all
// when that part is blank.
// A new story follow-up's saved message includes its developer instruction.
// A session follow-up and an older story follow-up save only context, so they
// keep their separate instruction block.
// A launch handed a backlog reorder conflict has no developer's part: the
// instruction composed from its conflict takes that place.

import type { RecordedLaunchRequest } from "../src/agentLaunch.ts";
import { developerPart } from "../src/launchAttachments.ts";
import { reorderConflictInstruction } from "./reorderConflictInstruction.ts";
import { reportingInstruction } from "./reportingInstruction.ts";

export function unattachedInput(
  request: RecordedLaunchRequest,
  block: string | undefined,
): string | undefined {
  const adHoc = request.workflow === "ad-hoc" ? request : undefined;
  const saved = adHoc?.followUp?.context;
  const context = typeof saved === "string" ? saved : saved?.message;
  const developer =
    typeof saved === "object" ? { attachments: request.attachments } : request;
  const own =
    adHoc?.reorderConflict === undefined
      ? developerPart(developer)
      : reorderConflictInstruction(adHoc.reorderConflict);
  const identity = adHoc?.storyIdentity;
  if (own === undefined && context === undefined) return undefined;
  const story =
    identity === undefined || saved !== undefined
      ? undefined
      : `Taken story: ${identity}`;
  const reporting = reportingInstruction(request);
  return (
    block === undefined
      ? [context, own, reporting, story]
      : [block, reporting, story, context, own]
  )
    .filter((part) => part !== undefined && part !== "")
    .join("\n\n");
}
