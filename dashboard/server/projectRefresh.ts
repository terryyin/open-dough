// One server's project refresh. The Board and follow-up admission share the
// verified check and its pinned texts for the lifetime of their server.
import { PinnedTexts } from "./pinnedTexts.ts";
import { RetainedAnswers } from "./retainedAnswers.ts";
import { RevisionMemo } from "./revisionMemo.ts";
import { SharedVerifiedOriginTrunk } from "./sharedVerifiedOriginTrunk.ts";

export class ProjectRefresh {
  readonly pinned = new PinnedTexts(new RevisionMemo(new RetainedAnswers()));
  readonly trunks = new SharedVerifiedOriginTrunk();
}
