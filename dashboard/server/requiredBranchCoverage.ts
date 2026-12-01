// The exact branches a demand requires, covered beside the Board's watch in
// the same check. Each advertised head is kept readable under its Board-owned
// ref; a confirmed absence retires that ref, so a read no longer answers the
// deleted branch's old head. When a branch moves during the transfer or the
// transfer fails, every branch it carried keeps its former ref and is named
// unconfirmed: only the demands that required them miss this check, while
// the Board's confirmation still advances.
import type { ConfirmedBranch } from "./boardConfirmation.ts";
import type { GitCall } from "./gitRunner.ts";
import {
  branchRef,
  keepHead,
  keptHead,
  movedBranch,
} from "./verifiedBoardBranches.ts";

export type RequiredCoverage = {
  // Each required branch's advertised head, or a confirmed absence.
  readonly required: readonly ConfirmedBranch[];
  // Required branches this check could not confirm.
  readonly unconfirmed: readonly string[];
};

export async function requiredCoverage(
  branches: readonly string[],
  advertised: ReadonlyMap<string, string>,
  call: GitCall,
  // Rethrows a failure the whole check answers, such as a refusal or abort.
  failure: (error: unknown) => void,
): Promise<RequiredCoverage> {
  const covered = branches.map((branch) => ({
    branch,
    head: advertised.get(branchRef(branch)) ?? null,
  }));
  const kept = new Map<string, string | undefined>();
  for (const { branch } of covered)
    kept.set(branch, await keptHead(branch, call));
  const missing = covered.flatMap(({ branch, head }) =>
    head !== null && kept.get(branch) !== head ? [{ branch, head }] : [],
  );
  let unconfirmed: readonly string[] = [];
  try {
    if ((await movedBranch(missing, call)) !== undefined)
      unconfirmed = missing.map(({ branch }) => branch);
  } catch (error) {
    failure(error);
    unconfirmed = missing.map(({ branch }) => branch);
  }
  for (const branch of unconfirmed)
    await keepHead(branch, kept.get(branch), call);
  for (const { branch, head } of covered)
    if (head === null && kept.get(branch) !== undefined)
      await keepHead(branch, undefined, call);
  const failed = new Set(unconfirmed);
  return {
    required: covered.filter(({ branch }) => !failed.has(branch)),
    unconfirmed,
  };
}
