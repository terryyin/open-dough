# Browser proof after the Board record cutover

Owned revision `fb3ccaf6286a64696bd0e653dd006e1fe1ae897b`, GitHub Actions
[run 46215554561, attempt 1](https://github.com/terryyin/open-dough/actions/runs/46215554561/attempts/1).
The provider reports six failed E2E shards. The terminal inventory and the
complete shard 4 log name 105 failed cases across 61 spec paths. They are
retained under Git's `open-dough/evidence`, alongside the three path groups
`ci-46215554561-{done,observation,other}-specs.txt`.

The backend gate exercised the local file and listing operations,
reachability, attribution, byte fidelity and local corruption. The end-to-end
fixtures still control many of their browser sequences by holding or refusing
the fixture's GitHub contents and listing answers and count those requests.
For example, `recently-done-one-shot-review` waits for a pending Done body
whose old provider hold can no longer affect the regular local read. The
responsive-session test similarly holds the selected story's record after a
verified revision arrives. Hold and fail these reads at the authenticated
browser request boundary where they model an independent browser outcome.
Keep real origin publication and normal reads. Base read counts on the
boundary the browser actually uses. Provider-specific promises still in scope
use an operation that still asks the provider. Do not introduce a test-only
switch that restores the retired production path.

The shared `holdAuthenticatedReadsWhere` and the project-owned request
recorders are existing controls. Use domain-specific owners that the
scenarios already share. Establish the named promise and original assertion
before moving a fault or a count. Return a report of any observation that
cannot be preserved within the authorized story or existing proof boundary.

Slice 4 is paused with 26 files in the installed repair stash record. Its
changes are outside the diagnosis. The macOS host is on AC with 16 logical
cores, load recently 24–41, and neighboring worktrees running focused proof.
Use bounded focused baseline and repair checks. Do not add test timeouts.
Keep all known failures in view until acceptance and CI.

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Repair proof

The five disjoint cohorts cover all 61 signaled spec paths and 131 selected
browser cases. Affected cases that uncovered a fixture mismatch were
renewed after correction. The shared hold helper's original compatibility
cohort passed nine cases. The combined candidate passed Dashboard typecheck
and scoped lint checks, and the independent refactor found no bounded
changes. All changed source files project to at most 250 lines under the
repository formatter.

The focused receipts and dependency observations are under Git's
`open-dough/evidence` in `ci-done-cohort-return.md`,
`ci-other-cohort-return.md`, `repair-observation-return.md`,
`ci-reopened-board-return.md` and `ci-provider-cohort-return.md`.
They retain the original assertion, the observable replacement, and the
one-worker proof run at its exact recorded candidate. Hosted CI on the
published repair remains applicable.

The independent pass identified repeated authenticated record-vs-history
selection in nine tests and helpers. The wider cleanup spans refresh,
reopen, branch progress and readiness, and this repair leaves it for separate
consideration with its own focused proof.
