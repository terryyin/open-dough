// One live GitHub lookup for each repository and commit, shared until it
// settles. Successful records stay in the memo for subsequent readers.

import {
  OutstandingReads,
  RequestBoundReached,
} from "../../Distribution/src/skills/dough-execute-plan/scripts/github-request-outstanding.mjs";
import type { CommitAccount, commitViaGh } from "./ghCommit.ts";
import { GhFailure, readTimeoutMs } from "./ghRead.ts";
import type { RevisionMemo } from "./revisionMemo.ts";

export class CommitRecordReads {
  private readonly outstanding = new OutstandingReads<string>(readTimeoutMs());

  constructor(
    private readonly memo: RevisionMemo,
    private readonly readCommit: typeof commitViaGh,
  ) {}

  async read(
    repository: string,
    commit: string,
    retained: boolean,
    waiter: AbortSignal,
  ): Promise<CommitAccount> {
    const key = `${repository}\0${commit}\0\0commit`;
    // A retained answer is eligible per requesting pin. Only live lookups
    // are shared across pins, and the memo keeps their successful answers.
    const known = this.memo.held(key, retained);
    try {
      const text =
        known ??
        (await this.outstanding.waitFor(key, waiter, (signal) =>
          this.memo.recalled(key, false, async () =>
            JSON.stringify(await this.readCommit(repository, commit, signal)),
          ),
        ));
      return JSON.parse(text) as CommitAccount;
    } catch (error) {
      if (error instanceof RequestBoundReached)
        throw new GhFailure({ kind: "timed-out" });
      throw error;
    }
  }
}
