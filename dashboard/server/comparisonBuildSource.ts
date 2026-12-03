// External evidence read by the story CI comparison rules. Production reads
// Git history and CI artifacts; comparison selection never depends on the
// transport used to acquire those facts.
import type { CiProof, CiProofRun } from "../src/ciProof.ts";
import type { RevisionCiLookup } from "./baseCiRevisionNearest.ts";
import { firstParentChain } from "./baseCiRevisionGit.ts";
import { readCiProofArtifact } from "./ciProofArtifact.ts";
import { runGit, type GitCall } from "./gitRunner.ts";

export type ComparisonHistory = {
  // Infinity asks for all readable first parents, including the starting commit.
  readonly firstParents: (
    revision: string,
    limit: number,
  ) => Promise<readonly string[]>;
  readonly laterTrunk: (
    landing: string,
    head: string,
    limit: number,
  ) => Promise<readonly string[]>;
};

export type ComparisonBuildSource = {
  readonly lookup: RevisionCiLookup;
  readonly history: ComparisonHistory;
  readonly proofOf: (run: CiProofRun) => Promise<CiProof>;
};

export function comparisonHistory(call: GitCall): ComparisonHistory {
  return {
    firstParents: (revision, limit) => firstParentChain(revision, call, limit),
    async laterTrunk(landing, head, limit) {
      const { stdout } = await runGit(
        [
          "rev-list",
          "--first-parent",
          "--reverse",
          "--ancestry-path",
          `${landing}..${head}`,
        ],
        call,
      );
      return stdout.trim().split("\n").filter(Boolean).slice(0, limit);
    },
  };
}

export function comparisonBuildSource(
  lookup: RevisionCiLookup,
  call: GitCall,
  proof: {
    readonly repository: string;
    readonly signal: AbortSignal;
    readonly read?: typeof readCiProofArtifact;
  },
): ComparisonBuildSource {
  return {
    lookup,
    history: comparisonHistory(call),
    proofOf: (run) =>
      (proof.read ?? readCiProofArtifact)(proof.repository, run, proof.signal),
  };
}
