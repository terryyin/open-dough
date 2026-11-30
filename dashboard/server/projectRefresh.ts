// One server's project refresh: the pinned texts the Board publishes and the
// shared verified origin-trunk check, one generation and reuse clock per
// configured source, origin URL and Git credential
// (`./sharedVerifiedOriginTrunk.ts`). A server creates one for its lifetime
// (`./localBoundaries.ts`) and hands it to the authenticated read boundary
// (`./authenticatedRead.ts`) and the launch boundary (`./launchBoundary.ts`),
// so a Board open, fresh read, revision observation, follow-up admission and a
// Done Review open (`./storyReviewConfirmedTrunk.ts`) reach the same check.
// The server closes it last among them, ending a check still running.

import { PinnedTexts } from "./pinnedTexts.ts";
import { RetainedAnswers } from "./retainedAnswers.ts";
import { RevisionMemo } from "./revisionMemo.ts";
import {
  SharedVerifiedOriginTrunk,
  type SharedVerifiedOriginTrunkOptions,
} from "./sharedVerifiedOriginTrunk.ts";

export class ProjectRefresh {
  // Answers at resolved commits outlive this process; nothing else here does.
  readonly pinned = new PinnedTexts(new RevisionMemo(new RetainedAnswers()));
  readonly trunks: SharedVerifiedOriginTrunk;

  constructor(checks: SharedVerifiedOriginTrunkOptions = {}) {
    this.trunks = new SharedVerifiedOriginTrunk(checks);
  }

  close(): Promise<void> {
    return this.trunks.close();
  }
}
