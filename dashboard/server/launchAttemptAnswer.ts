// What a page asks about one kept attempt that its start left behind, and
// what the launches answer.
import type { PublishedSource } from "../src/publishedSource.ts";
import type { AgentLaunches } from "./agentLaunches.ts";

export type AdmittedAttempt = {
  readonly kind:
    "continue" | "reconciled" | "verify" | "update-worktree" | "no-session";
  readonly source: PublishedSource;
  readonly attempt: string;
};

export function attemptAnswer(
  { kind, source, attempt }: AdmittedAttempt,
  launches: AgentLaunches,
) {
  switch (kind) {
    case "continue":
      return launches.continueAttempt(source, attempt);
    case "update-worktree":
      return launches.updateWorktreeAndRetry(source, attempt);
    case "reconciled":
      return launches.reconcile(source, attempt);
    case "verify":
      return launches.verify(source, attempt);
    case "no-session":
      return launches.confirmNoSession(source, attempt);
  }
}
