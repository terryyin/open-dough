// A Review repository whose origin accepts a connection and never answers:
// an `ssh://` origin whose ssh command sleeps past any sync deadline the
// specs give, exec'd so an aborted fetch ends with its git. A project that never synced gets its repository created with
// that origin; renaming the fixture origin stays the refusing-origin fixture.
import { readFileSync } from "node:fs";
import { expect, vi } from "vitest";
import { mkdir } from "node:fs/promises";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { ReviewSyncDeadline } from "../../server/reviewRepository.ts";
import { releaseWhenFinished, type heldUploadPack } from "./heldUploadPack.ts";

export async function reviewOriginHangs(repository: string) {
  await mkdir(repository, { recursive: true });
  await git(repository, "init", "--quiet", "--bare");
  await git(
    repository,
    "config",
    "remote.origin.url",
    "ssh://example.invalid/x.git",
  );
  await git(
    repository,
    "config",
    "core.sshCommand",
    "exec sh -c 'exec sleep 5'",
  );
}

// An open's sync deadline short enough for a spec, whether or not the
// project synced before.
export const shortSyncDeadline = (ms: number) =>
  new ReviewSyncDeadline({ syncedMs: ms, neverSyncedMs: ms });

export const timedOutSync = (ms: number) =>
  `origin did not answer within ${ms / 1000} seconds`;

// Expire the Review's own deadline once Git has reached a deliberately held
// origin. The duration still determines the notice; Git startup uses no part
// of a real-time budget.
export async function expireHeldReview<T>(
  pack: ReturnType<typeof heldUploadPack>,
  ms: number,
  open: (deadline: ReviewSyncDeadline) => Promise<T>,
): Promise<T> {
  const elapsed = new AbortController();
  const deadline = shortSyncDeadline(ms);
  vi.spyOn(deadline, "of").mockResolvedValue({
    signal: elapsed.signal,
    seconds: ms / 1000,
  });
  const opening = open(deadline);
  releaseWhenFinished(pack.releaseFifo, [opening]);
  try {
    await expect.poll(() => readFileSync(pack.log, "utf8")).toContain("held\n");
  } finally {
    elapsed.abort();
    await opening;
  }
  return opening;
}
