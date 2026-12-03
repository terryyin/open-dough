# Remove leftover temporary files beside dashboard data

**Identity:** SEED-370#remove-interrupted-write-leftovers
**Source:** [Story](../../seeds/SEED-370-remove-old-dashboard-deployments.md#remove-interrupted-write-leftovers)

## Goal and scope

Reclaim the space used by interrupted replacements of the landed CI history
and CI follow-up ledger in the production dashboard home. Starting a
production preview attempts both ledgers, and a later write or preview start
retries leftovers. Keep canonical data and active writes intact. Deployment
retirement, cleanup for the separate usage and synchronous replacement paths,
and changes to the lock recovery policy are outside this plan.

The story's examples cover idle startup with existing leftovers, concurrent
startup during a legacy writer's replacement, and recoverable removal errors.
Use a disposable dashboard home for all execution proof.

## Current decisions

- Reuse the dashboard's existing per-document lock. The machine JSON
  writer already takes it before creating its UUID temporary and holds it
  through the rename. [Machine JSON replacement](../../../dashboard/server/machineJsonStore.ts)
- Removal of earlier usage pages demonstrates cleanup under a writer's lock
  for a retired storage format. The synchronous replacement helper handles
  caught errors for its own temporary, and its callers can write outside the
  machine JSON lock. Deployment cleanup determines whether whole
  deployments are in use. [Earlier usage pages](../../../dashboard/server/usageHistory.ts),
  [synchronous replacement helper](../../../dashboard/server/fileReplacement.ts)
- Put temporary pathname construction and candidate recognition together.
  While holding the document lock, enumerate direct siblings and unlink only
  regular files with the exact document basename, UUID suffix produced by
  existing writers, and `.tmp` extension. Preserve unrelated entries and
  preserved unreadable copies. Treat a missing directory or a disappeared
  entry as already clear. Report other failures with path and reason and
  continue with independent candidates. No file-age or open-handle heuristic
  is needed.
- Call the same cleanup from the locked machine JSON writer before it chooses
  the next temporary. That also handles a write attempt whose change returns
  `leaveMachineJson` and naturally applies to other callers of that same
  writer. Do not touch the canonical file to trigger cleanup. Keep the existing
  unconditional cleanup of the current write's temporary, publication
  durability, post-write callback, and machine-document revision semantics.
  Keep the new directory work out of the 238-line store module.
- Production preview startup resolves both paths from the existing
  `historyStore` and `followUpStore` descriptors. Factor the immediate
  acquisition path in [machineJsonLock.ts](../../../dashboard/server/machineJsonLock.ts)
  so startup can try the same lock once without waiting on or reclaiming an
  existing lock. Skip a contended ledger and continue with the other. The
  normal writer keeps its existing retry and abandoned-lock handling. Release
  every acquired lock even if cleanup fails. Place the startup call at the
  preview hook in [the Vite configuration](../../../dashboard/vite.config.mts)
  so direct production preview and watcher-launched preview use the same path.
- Follow [ADR 0002, Software development lifecycle
  principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  with one ownership rule and direct proof at the existing write and startup
  entry points. Under [ADR 0008, Project dashboard domain and
  architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md),
  cleanup stays in machine-local dashboard persistence and does not modify the
  project record or publication workflow.
- Follow the North Star's [directly testable production
  code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Vitest and Playwright
  roles](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Use backend Vitest and real scratch files. A backend runtime case can
  exercise the preview subprocess and HTTP readiness with a small static
  artifact, without an app rebuild or browser interaction. Apply
  [MakeMe selection and repository test conventions](../../../AGENTS.md#test-automation)
  before editing tests. The local gates are the focused backend cases, authored
  lint, and dashboard typecheck for the changed typed server and configuration.
  Prefix delegated focused verification with
  `npm run --silent lint -- --authored &&`. If a long macOS check is needed,
  run it on an awake machine on AC power under `caffeinate -s -i`. Follow the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Decisive premises

Observed on 2026-12-03 at baseline `d23ce2e10`, with Node 24.21.0. The
runtime probes used this preparation checkout and were cleaned up.

| Consuming operation | Observation and consequence |
| --- | --- |
| Recognizing the existing production data | Read-only `readdirSync` and `lstatSync` of the actual dashboard home found 14 history and 6 follow-up regular files with the writer's UUID pattern and a combined size of 311,314,023 bytes. Neither document lock was present in that snapshot. There is no need to read or parse temporary contents to identify the candidates. |
| Retrying at the existing writer entry points | `node --input-type=module` in a scratch home called `updateProjectHistory` and `changeFollowUps`. Both wrote and read back valid canonical JSON while their pre-existing matching temporaries stayed. A second `changeFollowUps` returning `leaveMachineJson` kept the canonical bytes and also left its temporary. The slice can distinguish cleanup from a rewrite and exercise both write routes directly. |
| Eligibility while a legacy writer is live | A forked Node process used the existing `acquireWriteLock`, wrote and closed an exact-format temporary, then waited for a message. The parent tried `mkdir` for the same lock and received `EEXIST` while both temporary and predecessor were readable. The child then renamed successfully. A later lock holder unlinked a planted matching sibling and independently read the intact canonical bytes. This observes both mutual exclusion during the critical closed-before-rename interval and removal under a later acquisition. |
| Starting a preview with existing files and no CI write | `npm run preview:dashboard -- --host 127.0.0.1 --port 0 --strictPort --outDir <scratch>` used the real configuration, an empty production project list, and a disposable home. Loopback served the fixture HTML with HTTP 200, both seeded temporaries remained, and the checked canonical bytes were unchanged. The static artifact only replaces the bytes served by Vite. The production server configuration, startup hook, and file paths are the ones that consume the cleanup. |

## Execution context

Story Branch Mode, publisher `dashboard-territory.local-open-dough`, agent
Sola-chan, and branch `codex/remove-leftover-temporary-files-beside-dashboard`.
The owned worktree is `.worktrees/remove-leftover-temporary-files-beside-dashboard`
under the integration checkout `/Users/terryyin/git/open-dough`. The starting
revision is `727473d0b8de8a0f13bbbe621b9132219a40cb18`. The established claim
`f327e6bb6db654096067214a6a1d2a5519ba8007` was accepted on `origin/main`
and is the initial published base on the remote story branch. The claim's CI
is unobserved by this execution. Local `npm ci` and dashboard typecheck passed
on Node 24.21.0. The worktree's creation ref names this story.

The Codex observer watches GitHub Actions `ci.yml` for the story branch as
`codex-4591c720-3462-4d39-88d4-493c2a93ab89` in
`/tmp/dough-ci-501/watch-VI6jvZ` from the owned worktree. Its cell is `g124:14`,
shell session is `87178`, and process ID is `70732`.

Slice 1 was accepted on the story branch at
`56b1337777d768ef46114d36734193138404c292` and registered on that observer.
CI on that revision exposed an early prompt read in two Cursor model launch
test cases. The [repair evidence](diagnosis-cursor-model-prompt.md) records the
matching controlled failure and two passing Chromium cases with the submitted
input wait. Repair `7fd0e088f1c58e8862654dcd3ca2c6e637471183` was accepted and
registered on the same story branch before the preview slice resumed.
Slice 2 was accepted at `0d0b76852d2b1eb1ecdd0d1c4825bb015611e080`
and registered on that observer.

## Ordered slices

### 1. The next ledger write reclaims leftovers
Type: Behavior
Status: done

A ledger has an abandoned UUID temporary alongside an existing document.
A later write attempt acquires the ledger lock and removes the leftover. The
ordinary write publishes the intended document. A no-op keeps the same
canonical bytes and document revision. If one eligible unlink fails, the
diagnostic names the file and reason. Other candidates are still attempted, and
the next attempt can remove the failed candidate once the error clears.

Proof: Add `backend-tests/intent/interrupted-ci-ledger-writes.spec.ts`
using `updateProjectHistory` and `changeFollowUps` with typed changes and a
disposable home. Assert real directory entries and canonical bytes, including
an unrelated temporary, a preserved unreadable copy, and a matching directory
or link. Use the real lock and filesystem, with one unlink fault for the
failure case if needed to produce it deterministically. Verify the failed
entry remains, another matching entry disappears, the attempted write
publishes, and retry clears the failed entry. Run
`npm run test:dashboard:backend -- interrupted-ci-ledger-writes.spec.ts ci-follow-up-changes.spec.ts machine-json-revision.spec.ts`
to keep the durable notification and revision consumers covered. The existing
writer without cleanup must fail the leftover assertion.

Accepted proof on Node 24.21.0 used a disposable home and the production
writer entry points. The new spec failed on the original writer's leftover
assertions. With cleanup, the history write published its new order and removed
its leftover. The follow-up no-op kept canonical bytes, revision, and the
protected sibling entries. A refused unlink reported the candidate and reason,
the ordinary update published, and a later attempt removed the leftover.
Candidate inspection cases also observed that a disappeared file is skipped
quietly and a refused lookup is reported without stopping other cleanup.
Node can resolve unknown directory-entry types while reading a directory, so
listing names before inspecting candidates keeps lookup failures local to the
matching file in both callers.

`npm run --silent lint -- --authored && npm run test:dashboard:backend -- interrupted-ci-ledger-writes.spec.ts ci-follow-up-changes.spec.ts machine-json-revision.spec.ts`
passed 10 tests across the new writer, follow-up notification, and machine
revision specs. `npm run --silent lint -- --authored && npm run typecheck:dashboard`
passed for the store, cleanup module, and typed callers.

### 2. Production preview reclaims leftovers before any new ledger write
Type: Behavior
Status: done

A production preview starts with abandoned files alongside both CI ledgers
and no projects producing new ledger data. It serves requests and removes the
eligible files while keeping canonical and unrelated entries intact. When
another process holds either lock, the preview still serves and cleans the
other ledger. The first writer can publish its complete document, and a later
pass clears any leftovers after the lock is released.

Proof: Add `backend-tests/runtime/production-ci-ledger-cleanup.spec.ts`
starting the real production preview configuration in a disposable home.
After an HTTP response from the preview, assert file presence and canonical
bytes independently. A separate active-writer case coordinates a child through
the existing lock and closed-before-rename point, checks that serving starts
and the active file survives, then lets the child rename and checks the later
pass. Also observe a diagnostic and successful HTTP response when the
filesystem refuses acquisition or enumeration for one ledger. A missing
dashboard directory permits normal preview startup. Verify removal and the
busy-ledger skip by disabling each rule in scratch before acceptance. Run
`npm run test:dashboard:backend -- production-ci-ledger-cleanup.spec.ts serving-modes.spec.ts`.
Keep the fixture and child owner in the spec or existing MakeMe data builders.

Accepted proof used the real production Vite configuration, disposable homes,
and HTTP 200 responses from a small static fixture. With both ledgers idle,
the preview removed their UUID temporaries and preserved canonical and
protected sibling bytes. Separate history and follow-up cases paused a legacy
writer after it closed its temporary. Each preview cleaned the other ledger
while the live writer retained its file and later renamed it successfully.
A later preview removed the abandoned sibling. A refused history lock was
diagnosed without interrupting serving or follow-up cleanup. A missing
dashboard directory permitted serving without a cleanup warning.

`npm run --silent lint -- --authored && npm run test:dashboard:backend -- production-ci-ledger-cleanup.spec.ts serving-modes.spec.ts interrupted-ci-ledger-writes.spec.ts start-store-exit-lock.spec.ts`
passed 16 tests. The dependent writer tests retained exit cleanup and stale
lock recovery observations after factoring the shared lock attempt.
`npm run --silent lint -- --authored && npm run typecheck:dashboard` passed.
In a disposable clone, disabling preview removal left a temporary after HTTP
readiness. Disabling the busy-ledger skip made both busy variants fail when
reading their live temporaries after HTTP readiness.

## Execution complete

Product advice: no change. The two entry points share the same cleanup and
writer-lock rules. The delivered change stays within machine-local persistence
under [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md).
The focused proof distinguishes active-write protection and removal. The
Cursor CI repair preserves its existing prompt and continuation assertions.
The process review recorded the backend title selection issue in
[DearDough](../../../DearDough.md#dd-683).

## Concern evidence

Slice-plan refinement was unnecessary. The two bounded slices deliver
independent cleanup triggers with one rule, and each proves its own caller.
No unresolved slice-specific concern was found.

## Story obligations

### G1. An entry lookup failure can suppress cleanup of independent candidates

Reported: slice 1 — "The independent refactor pass found that Node's typed directory listing rejects the whole listing if its fallback lstat fails on any entry, including an unrelated entry that has disappeared."
Story clause: "Cleanup identifies the failure and still tries the other candidates."
Disposition: proved by slice 1: `dashboard/backend-tests/intent/interrupted-ci-ledger-writes.spec.ts` observes independent candidate removal after an ENOENT or EACCES lookup through `changeFollowUps`; the former stays quiet and the latter names the refused path and reason.
