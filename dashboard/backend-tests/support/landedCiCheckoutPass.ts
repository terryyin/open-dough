// One landed CI pass over a materialized checkout: production reads the
// project's CI and CI proofs from that checkout and keeps the machine's
// history. The checkout's tracking ref stands in for the verified trunk later
// builds are judged against.
import type { LaunchLanding } from "../../src/launchLanding.ts";
import type { PublishedSource } from "../../src/publishedSource.ts";
import {
  readIntentCiProof,
  type IntentCiProofReaders,
} from "../../server/intentCiProofRead.ts";
import { keptLandedCiHistory } from "../../server/landedCiHistoryStore.ts";
import {
  collectLandedCiPass,
  type LandedCiPassInputs,
} from "../../server/landedCiPass.ts";
import { passRead } from "../../server/landedCiPassRead.ts";

export async function collectCheckoutLandedCiPass({
  source,
  repository,
  receipts,
  stopped,
  read = {},
  proofs = {},
  readProof = (project, subject, signal) =>
    readIntentCiProof(project, subject, signal, () => repository, proofs),
}: {
  readonly source: PublishedSource;
  readonly repository: string;
  readonly receipts: readonly LaunchLanding[];
  readonly stopped: AbortSignal;
  // The CI read's providers and artifact reader; production's when absent.
  readonly read?: Parameters<typeof passRead>[3];
  // The CI proof readers at the checkout; production's when absent.
  readonly proofs?: Partial<IntentCiProofReaders>;
  // The pass's whole CI proof read, replacing the checkout's.
  readonly readProof?: LandedCiPassInputs["readProof"];
}): Promise<void> {
  await collectLandedCiPass({
    source,
    receipts,
    history: await keptLandedCiHistory(source.id),
    repository,
    stopped,
    trunk: () => Promise.resolve(`origin/${source.ref}`),
    read: passRead(source, repository, stopped, read),
    readProof,
  });
}
