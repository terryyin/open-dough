# Report a missing exact run without inferring coverage

**Identity:** SEED-423#report-a-missing-exact-run-without-inferring-coverage
**Source:** [Report a missing exact run without inferring coverage](../../seeds/SEED-423-shrink-the-installed-distribution.md#report-a-missing-exact-run-without-inferring-coverage)

## Goal and scope

Report that a requested revision has no exact CI run when the observation
supports that fact. Complete accepted work from exact evidence or a declared
later integrated-state validation, with the measured revision identified.
Remove the installed machinery that derives a skip or verdict from workflow
paths and a previous run. Production Dashboard build qualification, CI
scheduling, provider contracts, and the GitHub request owner are outside the
change. The installed copies update through the normal release.

## Current decisions

- Reuse exact attempt selection, the existing `integratedStateCompletion`
  judge and its ancestry evidence, and the Dashboard's existing `no-build`
  gap. Exact attempt status, completion eligibility, and queue progress are
  different facts. A missing run stays unresolved unless a current,
  policy-compatible descendant validates the integrated snapshot. The
  Dashboard continues to resolve comparison builds under its own evidence
  rules.
- Open Dough's published `ci.yml` excludes `.planning/**` and `docs/**`, and
  `.planning/open-dough.json` declares `ci.yml` / `push` for integrated-state
  completion. A docs-only tip can wait for a later push that triggers CI.
  It supplies an unresolved receipt if no evidence arrives within the
  existing bound. Do not dispatch a run or change triggers from the reader.
- Keep proof attached to its observed revision under
  [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#domain-concepts-and-relationships).
  Resolve the Dashboard gap using the existing published inputs per
  [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  The planned change removes Git reads for path inference.
- Follow [ADR 0010 — Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md#decision).
  Record the installed code removed and the tradeoff in time to a verdict
  for an ignored-only tip. The eight audit modules total 1,143 lines at
  `822fecdae`. Compare their surviving responsibilities, including any
  relocated code. The 500 to 800 line estimate guides the work. The exact
  and integrated evidence contracts determine what earns its place.
- Use the existing typed handlers, fixture data, and page objects under
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  The browser case changes its expected source cue and continues to observe
  the comparison from Review, following [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).

## Decisive premises

Observations used the owned preparation checkout at `822fecdae` or
`0cc4c9bfd`. The product, test, workflow, and CI configuration paths used
by these observations are identical across those revisions.

| Premise | Consuming observation | Result |
| --- | --- | --- |
| The mailbox currently infers a successful ancestor and the Dashboard infers a skip from the docs-only diff | `node --test --test-name-pattern 'ignored-only descendant of a successful ancestor\|path-confirmed skip' Distribution/tests/skills/dough-execute-plan/ci-revision-coverage-not-required.test.mjs Distribution/tests/support/requested-revision-ci-status.test.mjs`. In a scratch observation, short-circuit only path-based verdicts at the two classifiers and restore the original bytes. | Both mailbox variants observed `undiscovered` and dropped the successful basis. The Dashboard observed `no-build` in place of the inferred skip. The three assertions failed at the changed answer and passed after restoration. |
| The later validation rule already works for a missing or superseded run, with no independent repair bypass | `caffeinate -s -i node --test Distribution/tests/skills/dough-execute-plan/ci-integrated-state-journey.test.mjs Distribution/tests/skills/dough-execute-plan/ci-integrated-state-replaced-basis.test.mjs Distribution/tests/skills/dough-execute-plan/ci-queue-coverage.test.mjs` | Twelve pass. The installed observer/CLI names accepted B and validated C with confirmed shutdown, including docs-only B. Without the declaration B stays unresolved. Exact failure keeps the observer. The queue advances without a verdict and requires policy-compatible ancestry for a descendant. |
| The live comparison and collector consume the inferred skip | `npm run --silent test:dashboard:backend -- --workers=1 ci-comparison-selection.spec.ts ci-comparison-exact-landing.spec.ts ci-comparison-finality-no-run.spec.ts production-qualification.spec.ts` and the same runner on `landed-ci-history-gaps.spec.ts landed-ci-history-pending-proof.spec.ts ci-comparison-equivalent-wall.spec.ts` | Thirteen and four pass. Missing code landings can refresh to exact. An inferred skip can stand in for a landing's proof or wall time. The history reader can expose that measured build after collection, including after an unanswered proof read recovers. |
| The browser route reaches both missing-run recovery and equivalent timing | `caffeinate -s -i npm run --silent test:e2e -- --workers=1 --reporter=line intent-ci-comparison-missing-run.spec.ts intent-ci-comparison-skipped-landed.spec.ts` | Three pass. Review initially shows missing or equivalent, as seeded, and the captured missing landing advances through queued to measured exact on both refresh routes. |
| The workflow parser still has an operational consumer | `production-qualification.spec.ts` in the backend run above drives `qualifyChangedPaths` with published policy text and NUL-delimited path data, including an unreadable or unsupported policy. | The policy distinguishes an excluded-only range from changes that warrant rebuilding. The boundary refuses unreadable or unsupported input. Relocate the parser after its CI-reporting callers drop it. |
| The retained history reader and production watcher reach the affected boundaries through their normal routes | `npm run --silent test:dashboard:backend -- --workers=1 landed-ci-history-no-proof-recovery.spec.ts landed-ci-reader-restart.spec.ts` and `caffeinate -s -i npm run --silent test:e2e -- --workers=1 --reporter=line production-watcher-updates.spec.ts` | Two and ten pass. The collector can reevaluate an eligible stored gap while a browse leaves the saved bytes alone. The watcher skips excluded changes, follows the published policy over a local edit, and preserves its baseline on unsupported input. Run the watcher spec as a serial file because the policy cases need the earlier activations. |

## Ordered slices

### 1. Report the missing run in Dashboard comparisons

Type: Behavior
Status: done
Estimate: 12–15 active minutes

A completed list read for a requested revision with no exact run shows
`No build at <short SHA>` with plain missing-run wording, including a
docs-only comparison endpoint. Remove workflow/diff inputs from requested
status and the inference-only ancestor lookup. Keep independent ancestor
selection for ordinary Baseline or Branch proof, the exact Landed recovery
route, and already supported selections following a provider-reported
skip or cancellation. Provider read failures keep their own answer.
The affected boundary is the typed comparison read with requested and
pinned revisions, listed attempts, first-parent history, and proof reader.
The old inferred equivalent remains reachable only through retained history
until slice 2, not through a fresh comparison.

Proof: update the affected cases of `ci-comparison-selection`,
`ci-comparison-exact-landing`, `ci-comparison-finality-no-run`, selected
endpoint and equivalent-wall readers. Keep provider-reported skip data for
cases asserting independent equivalent-build behavior. Update the reached
E2E comparisons so a planning-only landing has no substitute timing and a
later exact attempt still recovers. Check source cue, proof identity, and
that missing Landed makes no ancestor proof read just to explain absence.

Accepted proof (9.8 active minutes): `requestedRevisionCiStatus(sha, runs)`
reads only listed attempts and reports `No build at <short>: CI has no run
for this revision.`; the comparison history no longer reads workflow text or
diffs. Backend `ci-comparison-` + `landed-ci-` + receipt + qualification
(221), E2E missing-run, skipped-landed, adapter-planning-skip, pending-proof,
done-prior-provenance and `intent-ci-comparison` (8), four frontend
comparison specs (18), Distribution dashboard-support tests (21) and
typecheck pass. Learnings: shared fixtures (`representedFinalityFacts`,
`landedCiPassInputs` skips, the skipped-landing E2E fixture) relied on the
inferred skip; equivalent-build cases now carry a provider-reported skipped
run. The fresh history collector shares `landedWithoutVerdict`, so new
collections already stop inferring; slice 2 concerns stored entries only.
The wall-time history E2E consumers were reached too: the provenance case
now serves provider-reported skips, and the adapter case expects the
missing-run gap (S final `No build`, newest T `Pending`). All of
`e2e/intent` (113) and `dashboard/frontend-tests/intent` (399) pass.

### 2. Keep inferred equivalents out of current wall-time history

Type: Behavior
Status: done
Estimate: 12–15 active minutes

A landing with no exact run collects a gap under the existing finality
rules. Existing equivalent points or gaps without retained provider
provenance must become eligible for re-observation instead of continuing
to stand for that landing. Persist the provider evidence for newly
confirmed equivalent selections. Reuse the local history store and
existing collection/finality rules. Keep actual measured runs under their
own identities, and keep history browsing local. An unanswered provider
read leaves the landing awaiting evidence.

Proof: drive the collector and local history read with landing/order data,
typed listed attempts and proof answers. In `landed-ci-history-gaps`,
`landed-ci-history-pending-proof`, and the retained-window/restart or finality
cases reached by the trace, observe the missing and legacy points, provider
skip with timed proofless build, and an exact run at a separate landing.
Assert the entries and prior-build reference across persistence and reread.
Seed legacy observations only as preconditions.

Accepted proof (7.3 active minutes): kept observations name the provider's
`skippedRun`; a kept equivalent point or skip-resting gap without it is
re-observed by collection (`skipWithoutProviderEvidence`), replacing the
no-proof reopen flag. `landed-ci-history-legacy-skips` observes a legacy
point turning into a `no-build` gap, a legacy no-proof gap joining run 81
as `equivalent` with `skippedRun` saved, the exact landing keeping run 81,
an expired gap staying expired, browse leaving bytes unchanged, and a
second pass byte-identical. Full Dashboard backend suite (2302), frontend
intent (399), 12 traced E2E specs (20) and Distribution history-builder
tests pass. It replaces `landed-ci-history-no-proof-recovery`.
The refactor pass's backend rerun timed out 20 cases at 5 s in four files
it reaches only through shared modules (`landed-ci-adapter-repeat-comparability`,
`ci-comparison-mounted-review`, `landed-ci-follow-up-checkout-gone`,
`landed-ci-repeat-admission`) at load 32.8; all 22 pass rerun alone at load
23–32 and in the accepted full run. They remain load-sensitive test defects.

### 3. Observe exact attempts and integrated validation

Type: Behavior
Status: done
Estimate: 12–15 active minutes

Register and poll B with no exact run. Its own state stays undiscovered.
Only the declared later validation can add a completion verdict for B.
Stop producing `not_required` and stop passing inferred ancestor failures
into `watch-ci-execution` for B. Share existing attempt choice and own-state
recording. Remove obsolete path eligibility in the integrated judge while
preserving current-attempt verification, pending progress, and exact failure.
Keep the legacy receipt-reading path until slice 4. It cannot be fed by a
new record after this slice.

Proof: adapt `ci-integrated-state-journey`, `ci-integrated-state-replaced-basis`,
the path-inheritance observer cases, and the registered and late failure
cases. Real Git history plus the GitHub or adapter attempt stand-in must
reach an actual poll, then the completion command or failure event. Observe
A green alone leaving B unresolved, C green completing it with B and C
separately, C without the declaration or the wrong ancestry proving
nothing, and an exact failure retaining observation. Distinguish a
separately registered failure from an unregistered ancestor. Keep late
exact discovery and the discovery-delay advisory.

Accepted proof (8.0 active minutes): a registered revision with no exact
run stays `undiscovered`; coverage writes no `not_required` record, the
path classifier module is removed, ancestor runs no longer feed failure
acquisition, and the integrated judge considers only undiscovered or
incomplete revisions. `ci-monitor`, `ci-completion-wait` and `custom-ci`
no longer direct action on an ancestor's state. Lint plus 186 reached
Distribution test files pass. `execution-completion-recovery-merge` needed a
virtual-clock bounded recovery once a pending parent stopped holding
observation open. Slice 4 adds the shutdown reading of an old
`not_required` record, whose observer test this slice retired.

CI repair (run 47012769997, Distribution Tests 3/3): the substitute
owned-context trunk closure committed only `.planning/` and waited for a
`not_required` record. Every closure scenario except `ignored-only` now
changes a product file with its own exact run (see
[diagnosis](diagnosis-ci-47012769997-trunk-closure.md)); the owned-context
substitute on three hosts, CI share 3/3 and the delivery-evidence checks
pass. Slice 4 re-specifies the paid `ignored-only` closure case, which still
expects `not_required`.

### 4. Report missing exact evidence from held or recovered mailboxes

Type: Behavior
Status: done
Estimate: 12–15 active minutes

Local await, completion, terminal reporting and managed recovery identify
the absent run at the requested SHA with no verdict. Read an old
`not_required` record as missing exact evidence. A retained integrated
validation may identify the independent later run under the current
evidence rules. Old basis data cannot establish success, failure or pending
progress. Keep registration, unavailable/expired reasons, original
deadlines, shutdown gates and unread actionable failures. Update the
affected installed guidance in the same slice as the receipt change,
including `ci-completion-wait`, `ci-monitor`, `fresh-increment` and
`custom-ci`. In slice 3, align any instruction that would have an agent
act on an inferred ancestor failure.

Proof: `execution-completion-recovery-merge` with a real published merge and
provider stand-ins proves that neither merge parent supplies its verdict.
`ci-mailbox-await`, completion-budget, success-identity, stop and host
completion cases exercise an older record, actual exact and integrated
results, queue/deadline and shutdown boundaries. Use existing deterministic
time options for bounded waits and inspect the full receipt, including
accepted and validated revisions and shutdown.

Accepted proof (8.4 active minutes): every mailbox reader goes through
`readRevisionCoverage`, which reads an old `not_required` record as
`undiscovered` without its basis. Await (virtual clock) times out with exact
`undiscovered` evidence over a successful old basis; completion with a
retained integrated validation names accepted `undiscovered` and the later
validated run; the Codex stream takes its verdict only from the exact record;
stop and `result.json` list the old record as `undiscovered`; closure
selection reports the ended gap; merge recovery names L's own absent run for
parent success, failure and pending with the original deadline. Lint plus
64 reached Distribution files, the owning Dashboard pending-CI spec and the
unpaid closure, identity and delivery-evidence evaluations pass. The paid
`trunk-closure/ignored-only` case is removed: its only purpose was completion
from an ignored-only basis, and keeping resources on a verdict-less receipt
is proved by `trunk-closure-completion-gate`. `native-delivery-updated-use-adapters`
timed out at 182 s of its 180 s deadline at load 10–12 and passed alone; it
remains a load-sensitive test defect outside this change.

### 5. Look up only the target's integrated-state candidates

Type: Structure
Status: done
Estimate: 8–12 active minutes

Remove the all-branch candidate request left over after slice 3.
Keep bounded same-target history because ordinary startup acquisition
omits some completed candidates. Reuse the existing current-attempt, job,
and ancestry verification, including the bounded object fetch. Keep custom
adapter progress and the release of stale evidence on failed discovery.
Remove helper branches made unreachable by retiring inferred coverage.

Proof: the installed GitHub fixture journey completes from C even when C
was absent from the startup stream, with no all-branch history request.
Run the matching `ci-integrated-state-judge*`, custom-adapter, queue and
stop consumers. Observe current attempt rejection, foreign target
rejection, absent policy, and non-renewal of stale evidence.

Accepted proof (7 active minutes): integrated-state candidate discovery
lists only the target branch's recent push runs (up to 100); the all-branch
request and its helpers are gone. `ci-integrated-state-journey` asserts no
listing other than `runs?branch=main`, and fails when the branch-less request
is restored. Lint plus 66 Distribution files pass, including the judge,
custom-adapter, stop, replaced-basis, current-attempt, queue and proof
consumers. Branch-less `listRuns` stays for `ci-proof-attempts`.

### 6. Keep workflow filtering with production build qualification

Type: Behavior
Status: done
Estimate: 8–12 active minutes

A fresh installation contains no workflow-path inference parser or
classifier for CI completion. Keep the existing published push policy
reader and matching semantics beside `productionQualification.mjs`, its
remaining production caller. Remove comparison Git diff parsing and
fixtures only if their independent consumers have moved or no longer
need them. Measure shipped code at the audit boundary and record the
remaining parser code with its production responsibility.

Proof: `production-qualification.spec.ts` and the reached production
watcher chain preserve published policy, mixed changes, rename endpoints
and refusal. Run the maintained shipped-payload/import checks and look
for callers of the removed paths on the final checkout. Neither the
release process nor the installed copies are executed from this slice.

Accepted proof (3.6 active minutes): the installed `dough-execute-plan`
scripts no longer contain `ci-path-applicability.mjs` or
`ci-workflow-path-policy.mjs`. The published push policy reader moved to
`dashboard/server/ciWorkflowPathPolicy.mjs`, returning only the push
exclusions it still validates for, beside
`productionQualification.mjs`, which splits its own NUL-delimited paths, so
diff-status parsing and the classifier were removed. Its seven unit cases
are plain Vitest. `production-qualification` and the policy spec (9), the
serial production watcher and qualification E2E (11), eight reached
Distribution tests and five installer payload checks pass.

ADR 0010 measurement: the plan's eight-module list could not be recovered,
so the measured boundary is every Distribution script naming the inference
terms at `822fecdae`: 1,934 lines then, 1,339 now (−595), with three
modules gone. Across all installed `dough-execute-plan` scripts the story
removes 598 net lines. The remaining parser is the 151-line Dashboard
reader, not installed, whose only production responsibility is letting
production qualification decide whether a published range warrants a
build. An ignored-only tip now waits for a later push's validation, or
stays unresolved within the existing bound, instead of completing at once.

## Local verification

Use the maintainer [test instructions](../../../AGENTS.md#test-automation),
installed MakeMe and Page Objects selections before test changes and
[skill authoring guidance](../../../AGENTS.md#skill-authoring) before
changing shipped guidance. Keep default test timeouts. Run focused proof
for each slice and `npm run --silent lint -- --authored` before its runner.
Run long macOS checks on AC power with an awake machine under
`caffeinate -s -i`. Distribution uses `bash scripts/test.sh <paths>` with
Bash 5 on PATH. Dashboard uses `npm run --silent test:dashboard:backend --
<specs>` or `npm run --silent test:e2e -- --workers=1 --reporter=line <specs>`.
Run Dashboard typecheck for scripts crossing its typed boundaries. Use
the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and [consumer trace](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace).

At each changed boundary trace `not_required_basis`, `discoverIntegratedCandidates`,
`nearestAncestorBasisSha`, `because CI ignores every change`, `No build at`,
and the removed imports as applicable. Run the reached direct fixtures,
history/refresh/cancellation and provider consumers, completion/recovery/stop
readers, and deployment qualification in their owning slices. Historical
planning and evaluation records describe earlier revisions. The currently
installed copies are released artifacts.

## Plan concerns

No separate refinement pass was needed. The plan owns fresh comparison,
retained history, observer production, retained mailbox reading, history
acquisition and installation at their respective proof boundaries. The
interim reader paths are retired by slices 2 and 4. This review found no
remaining slice-specific concern.

## Execution complete

Product advice: no product change now. A planning-only or docs-only tip now
has no verdict until a later same-target push validates it under
`integratedStateCompletion`, or stays unresolved at the bound. Watch this
story's own wrap-up and the first client Trunk Mode closure after release;
if closures routinely stall, plan a bounded follow-up on closure guidance
for a verdict-less planning-only tip rather than restoring inference.
Reconcile maintainer findings ODF-334 and ODF-259, which rely on the
retired behavior, at wrap-up. Residue is planned as
[Retire inferred coverage residue](../../seeds/SEED-423-shrink-the-installed-distribution.md#retire-inferred-coverage-residue).
Retire the legacy `not_required` reader and `skipWithoutProviderEvidence`
once a release no longer meets older records.
