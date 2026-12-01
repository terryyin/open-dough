import { GhFailure } from "./ghFailure.ts";
import { GitFailure } from "./gitRunner.ts";

export type OriginTrunkTransportOutcome =
  | { readonly kind: "missing-trunk" }
  | { readonly kind: "unavailable"; readonly failure?: GitFailure };

// Authentication failures keep the Board's HTTP category and Review's Git cause.
const refused = (status: 401 | 403, cause: GitFailure) =>
  Object.assign(new GhFailure({ kind: "http", status }), { cause });

// Git exit 2 is a missing ref. Exit 128 keeps Git's failure for Review,
// while the Board projects it as origin unavailable.
export function transportOutcome(
  error: unknown,
  signal: AbortSignal,
): OriginTrunkTransportOutcome {
  if (signal.aborted) throw error;
  if (!(error instanceof GitFailure)) throw error;
  if (error.stderr.includes("could not read Username"))
    throw refused(401, error);
  if (error.stderr.includes("returned error: 403")) throw refused(403, error);
  const code =
    error.cause instanceof Error && "code" in error.cause
      ? error.cause.code
      : undefined;
  if (code === 2) return { kind: "missing-trunk" };
  if (code === 128) return { kind: "unavailable", failure: error };
  throw error;
}
