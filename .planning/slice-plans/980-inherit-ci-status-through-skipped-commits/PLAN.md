# Inherit CI status through skipped commits

**Identity:** SEED-469#inherit-ci-status-through-skipped-commits

**Source:** [Inherit CI status through commits excluded from CI](../../seeds/SEED-469-inherit-ci-status-through-skipped-commits.md#inherit-ci-status-through-skipped-commits)

## Goal and domain rule

For a given check on a target, a commit excluded from CI inherits its parent's
effective CI status. Repeated exclusions lead to the current attempt at the
revision that actually ran. Every CI wait uses that answer. The requested
revision still has its own exact coverage and the source run owns its tests
and timing. Keep the workflow triggers, Dashboard measurements and custom
adapter protocol outside this change.

The agent runs the existing command for the accepted SHA and acts on its
receipt. The command handles waiting. No caller needs a
skip flag, parent SHA, extra watch, or trigger push.

## Current decisions

- The execution observer already owns provider access, exact coverage,
  current attempts and integrated-state evidence. Record inherited evidence
  beside the exact record in the same poll. Keep one mailbox projection for
  read-only waits, completion and recorded verdicts. Reuse the bounded
  acquisition and current-attempt reads across SHAs in a poll. Keep the
  foreground readers local. Remove the closure-only lookup and caller-supplied
  evidence when the shared path serves closure.
- Start at the requested tip. Prove the selected published policy applies all
  the way to a same-target push attempt. A known pushed basis and an unbroken
  single-parent interval with unchanged applicable policy and exclusively
  ignored changes at **every** edge can establish exclusion across multiple
  possible push groupings. A planning-only last edge or a clean net diff
  across an intervening covered change cannot establish that fact. Inspect
  additions, deletions and both ends of renames. If push boundaries, provider
  filter limits, history, configuration or current facts leave eligibility
  uncertain, keep the applicable exact/integrated result or an explained gap.
  [GitHub push comparison rules](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#git-diff-comparisons).
- Reuse the narrow published-workflow reader in
  `ci-workflow-path-policy.mjs` and the observer's check, target, event,
  run and attempt validation. The Dashboard's `exactSkippedEquivalentSlot`
  serves measurements for a provider-reported skipped run. Its nearest-build
  lookup supplies no evidence about an excluded push. A cancelled or skipped
  provider attempt retains its existing exact semantics.
- An affirmative exact attempt precludes parent inheritance. Keep the
  existing eligibility for a separately validated later integrated result
  and its own provenance. An unresolved integrated judgment cannot hide a
  proven inheritance. A qualifying later green cannot acknowledge an owned
  failure. The basis may belong to another writer, and reading it never
  registers it as this execution's publication.
- Follow [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md),
  [ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md)
  and [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md).
  Apply the North Star topics [Resolve effective CI status in the execution observer](../../NORTH-STAR.md#resolve-effective-ci-status-in-the-execution-observer),
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Use the existing Distribution Node tests, real local Git and the existing
  GitHub-shaped fixture. Keep rule cases at their production boundary and
  preserve installed-command proof of the waits.

## Decisive premises

Observed in this preparation checkout at `8583c1a92`, Node 24.21.0.

| Question | Observation and result |
| --- | --- |
| Does ordinary completion already inherit a green build? | Scratch installed-command replay via `node --test Distribution/tests/skills/dough-story-wrap-up/skip-preparation-probe.test.mjs` (removed after observation). In `createIntegratedStateJourney`, declared `ci.yml/push`, committed the closure fixture's supported workflow at A, published A, ran its covered command and recorded its green attempt. Published three distinct `.planning/*.md` increments separately, registered only D and ran `completeWhilePending` after two observer polls. Across further polls it returned no verdict until cancelled. The receipt had `undiscovered`, integrated `no_candidate`, `wait_cancelled`, shutdown retained. The [source incident](../../seeds/SEED-469-inherit-ci-status-through-skipped-commits.md#inherit-ci-status-through-skipped-commits) records the real ten-minute timeout at 897a73057. |
| Which closure cases change? | `node --test --test-name-pattern='an excluded bookkeeping-only\|a continuation for the already accepted\|an exact failed closure\|a pending current parent\|a failed current parent' Distribution/tests/skills/dough-story-wrap-up/trunk-closure-path-exclusion.test.mjs` passed five cases. Installed finish retired on the green direct parent and on already-published success without a closure push. It held both pending and failed parents without a verdict. Exact failure returned failure and retained the observer. The fixture's default GitHub configuration omits integrated-state completion. |
| Can the fixtures exercise current evidence, recovery and its gates? | `node --test Distribution/tests/skills/dough-execute-plan/{ci-integrated-state-journey,execution-completion-recovery,execution-completion-recovery-merge}.test.mjs` passed 16 cases including nested cases. A real installed wait distinguished later validated green from B's own failure. Replacement preserved the original deadline and unread events. The adapter and GitHub merge cases stayed unresolved without qualifying evidence. These are controls. The new skip-specific assertions below must fail on the old behavior. |

## Ordered slices

### 1. Expose the published exclusion and source attempt to the observer

Type: Structure
Status: done

Move the reusable Git range/policy inspection out of
`trunk-closure-path-exclusion.mjs` alongside the shared workflow reader.
Separate verification of a current attempt's identity from classification of
its outcome where today's validator combines them. Keep the existing
direct-parent success caller working while exposing those two responsibilities
to slice 2. Reuse the project's Git and GitHub acquisition APIs. The inputs
are a published revision/range and selected workflow, plus the listed run,
authoritative current attempt and target. The next slice supplies these from
observation. Keep one implementation of each check.

Proof: exercise the installed finish for excluded, mixed, unsupported,
wrong-target, changed-attempt and exact-failure cases. Preserve its current
receipt and shutdown behavior at this boundary.

```sh
npm run --silent lint -- --authored && node --test Distribution/tests/skills/dough-story-wrap-up/trunk-closure-path-exclusion.test.mjs Distribution/tests/skills/dough-execute-plan/ci-integrated-state-judge*.test.mjs
```

Learnings: `ci-published-exclusion.mjs` beside the workflow reader exports
`publishedPushExclusion(inspection, sha, workflowPath)`, which inspects one
single-parent edge and throws on unreadable Git facts, and
`exclusionDiffBasis`. `ci-integrated-state-policy.mjs` exports
`currentAttemptIdentityMismatch(run, sha, current, { branch, policy })`.
`currentAttemptIneligibility` composes it with the outcome classification
for the judge. `current` carries `check` and `context`, and `sha` is
lowercase.

### 2. Observe the actual run behind an excluded revision

Type: Behavior
Status: done

The observer follows the proven interval and records the source SHA, check,
event, run, attempt, URL, outcome and exclusion evidence for the requested
revision. A read-only wait and recorded verdict use the same effective
status. Classify the source attempt once. A terminal result is immediately
available. For a running basis, follow only that work and count its fresh
progress. Suppress spurious missing-build advisories for established skips.
Recompute mutable evidence when a new poll sees a rerun, an exact attempt,
a contradiction or a failed lookup. If exclusion is proved independently but no applicable source can be read,
return the specific gap without waiting for a child run. Preserve exact coverage and the
registration set, including when the existing record predates this change.
Trunk final closure reads the same projection: remove its closure-only
lookup and qualification argument, and replace the direct-parent-only
assertions with source and requested SHA checks.

Proof: use an installed observer on a story target with a green source and
three excluded pushes, including another writer's intermediate publication.
Read the requested SHA through `await-revision` with no child run or later
push, with integrated-state policy enabled and disabled. Assert the source
run and exact gap, observer still live and no delayed-discovery notification.
Drive pending → failure and green → rerun through observed attempts. An
unregistered source generates no owned failure notification. A late exact
failure wins. Retain a positive later-descendant control and reject mixed
multi-commit pushes, an intervening covered edit then revert, inapplicable
workflow/config, unreadable facts, and an adapter with no skip evidence.
Distinguish an unproven skip from a proven skip with an unavailable source.
Use small cases at the range/attempt boundary for variants that need no
worker. Feed provider facts only, never a precomputed inherited verdict.

```sh
npm run --silent lint -- --authored && node --test Distribution/tests/skills/dough-execute-plan/{ci-excluded-revision,ci-revision-coverage*,ci-mailbox-await,ci-integrated-state-journey,ci-integrated-state-custom}.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure-path-exclusion.test.mjs
```

`ci-excluded-revision.test.mjs` is the planned focused proof. Between slices
2 and 3, completion-specific retention and the agent references still require
alignment with the shared observation.

Learning: `complete-revision` composes the `await-revision` projection, so
the installed finish changed as soon as the observer recorded inherited
evidence, and the closure shortcut raced the observer's first poll
(`slice2-proof-3.log`: five closure cases failed). The shortcut's removal and
its assertions therefore moved here from slice 3.

Learnings for slice 3: the record `coverage/<sha>.json` carries an optional
`inherited`, recomputed every poll while the exact state is `undiscovered`.
`inherited.source` has `sha`, `branch`, `check`, `event`, `runId`, `attempt`,
`url`, `outcome` and, while pending, `observedAt`. `inherited.exclusion` has
`workflow`, `pathsIgnore`, `basis` and `edges`. `inherited.gap` has
`reason: "source_unavailable"` and `detail`. The receipt's
`effectiveEvidence` is `{ source: "inherited", requested, inherited,
exclusion, gap?, integrated? }` from `ci-mailbox-effective-coverage.mjs`, and
the gap outcome is `unresolvedReason: "inherited_source_unavailable"`. A
validated later descendant still projects first as `integrated_state`. The
interval is bounded to 50 edges and the 100-run target history. Trunk finish
already completes on inherited success and returns an inherited failure with
resources retained (`trunk-closure-path-exclusion.test.mjs`).

### 3. Complete and recover the accepted revision from the same evidence

Type: Behavior
Status: done

Use the observer's projection in ordinary completion, final closure and its
continuations. Remove the repeated policy explanation in agent references.
Success
permits retirement after confirmed shutdown and existing failure handling.
Inherited failure identifies its owner and source, and fresh source progress
uses the existing pending handoff and original deadline. After interruption,
resume or replace the observer through the existing command. Keep old exact
records readable and stale inherited success ineligible after a rerun.

Proof: in the installed `complete-revision` and trunk `finish` journeys,
publish the chain with integrated-state completion enabled. Give CI a run
only at A. Demand a receipt for D that names A before a bounded guard can
cancel an erroneous discovery wait. Repeat finish for the already-accepted
closure on a replacement observer. Assert zero trigger/closure pushes,
confirmed shutdown and verified retirement. Exercise pending then resume,
owned unread failure and an unowned failed basis. Check the retained or
retired resources and original deadline as well as the verdict. Run the
existing merge and unavailable-provider controls. Review
the execution handoff, progress proof and wrap-up instructions against the
same example: one existing command, one receipt, no agent-side CI lookup.
A request for exact test proof can see the absence of an execution at D.

Learnings: the receipt's `effectiveEvidence.inherited.registered` says
whether this observer chain registered the source. An unowned inherited
failure returns `verdict: "failure"` with the observer retained under the
existing failure gate. A retained inherited success keeps one identity across
polls. The new guarded completion cases were not run against pre-story code;
the first decisive premise holds the old behavior they guard against.

```sh
npm run --silent lint -- --authored && node --test Distribution/tests/skills/dough-execute-plan/{ci-excluded-revision,ci-mailbox-complete,ci-mailbox-completion-*,execution-completion-recovery*}.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure-path-exclusion.test.mjs
```

## Execution complete

Product advice: no change to backlog priorities. One developer decision is
open from the product review. A single failed read of the source attempt
(`ci-excluded-revision.mjs`, the `readCurrentAttempt` catch) becomes an
immediate `inherited_source_unavailable` outcome, so `complete-revision`
ends unresolved and stops the observer on one transient provider error. The
story's "an unavailable source produces an explained gap without waiting for
a run at the skipped SHA" and the range case "a proven skip whose source
cannot be read is a specific gap, not a wait" pin that behavior. Recommended:
let a thrown source read count toward the poll's existing consecutive-error
tolerance, keep identity mismatches an immediate gap, and prove it with one
`complete-revision` case that rides out a single failed read. A correction
for it would also name the "no proven published exclusion" precondition in
the older tests that state the reversed rule
(`ci-revision-coverage-missing-exact-run`, `ci-mailbox-await-missing-exact-cases`,
`ci-revision-coverage-unregistered-parent-failure`,
`ci-integrated-state-failed-basis`, `ci-integrated-state-replaced-basis`),
rename `trunk-closure-path-exclusion.test.mjs` and its fixtures after the
trunk finish they cover, shrink its held-case table to the variants the
range cases leave unproved, and drop `registered` from the saved-success
identity. The process review is deferred into wrap-up.

## Execution context

Story Branch Mode in `.worktrees/inherit-ci-status-through-commits-excluded-from`
on `claude/inherit-ci-status-through-commits-excluded-from`, remote `origin`,
target `main`. Take accepted on `main` at `317cb1687`. CI source: GitHub
Actions `ci.yml` (display name `CI`) on `terryyin/open-dough`, observed on the
execution branch.

## Story obligations

### G1. The mixed closure case changes only a covered path
Reported: slice 1 — "It changes only a covered path (`closure.txt`), not covered plus ignored paths in one commit."
Story clause: "A batch changes product code and ends in a planning-only commit."
Disposition: proved by slice 2: `ci-excluded-revision-range-cases.mjs`, "a commit mixing product code with an ignored path" and "a multi-commit push whose last edge is planning-only" under "inherits no earlier green while its own run is undiscovered"; `provenInterval` in `ci-excluded-revision.mjs` checks every edge to the pushed basis

### G2. The closure script still performs its own provider lookup
Reported: slice 1 — "`validatedParent` still does its own provider work."
Story clause: "The observer owns skip detection and waiting."
Disposition: proved by slice 2: `trunk-closure-path-exclusion.mjs` is deleted and `ci-mailbox-complete.mjs` calls `awaitRevision` alone; `trunk-closure-path-exclusion.test.mjs` `assertInheritedFromParent` observes the installed finish reading the observer's inherited source

### G3. Agent references still name the removed closure evidence
Reported: slice 2 — "`wrap-up-closure-publication.md`, `ci-completion-wait.md` and `dough-story-wrap-up/SKILL.md` still name `excluded_closure_parent` and/or the deleted script."
Story clause: "Scripts and agents give the command their usual inputs and act on its receipt."
Disposition: proved by slice 3: no match for `excluded_closure_parent` or the deleted script remains under `Distribution/src`, `Distribution/tests` or `scripts`; `ci-completion-wait.md` describes the `inherited` receipt, and `fresh-increment.md` "Observe progress proof" keeps an exact-test promise unfulfilled on it

### G4. An unowned inherited failure is unobserved through completion
Reported: slice 2 — "Whether an inherited failure owned by another writer should gate retirement differently from an owned one" is open, and "Success naming and acknowledgement for `inherited` in `ci-mailbox-completion-state.mjs` are unreviewed."
Story clause: "A failure owned by another writer remains visible with its source."
Disposition: proved by slice 3: `ci-excluded-revision-completion-cases.mjs`, "a failed source another writer owns completes D as that source's failure" (`registered: false`, source and run named, observer retained under the existing failure gate, no notification), "a failed source this execution registered completes D as that owned failure" and "a failed source the ended observer registered stays this execution's own on the replacement observer's receipt for D"; `ci-mailbox-completion-success-identity.test.mjs` covers success naming

### G6. The receipt tells own from other sources without naming the other writer
Reported: slice 3 — "`registered: false` means \"not registered by this observer chain\"; it does not prove who the writer is."
Story clause: "Failure identifies the failing source and preserves repair ownership and acknowledgement."
Disposition: no user cost "Failure identifies the failing source and preserves repair ownership and acknowledgement.": the receipt names the failing source SHA, run, attempt and URL, and `registered` settles whether this execution repairs it; `ci-completion-wait.md` directs reporting an unregistered source's failure with its SHA and run, which is where its writer is found

### G5. The inherited source is judged at run level
Reported: slice 2 — "The source is judged at run level like exact coverage; `integratedStateCompletion.jobs` is not required of it."
Story clause: "A commit excluded from CI inherits its parent's **effective CI status** for the same check and target."
Disposition: no user cost "A commit excluded from CI inherits its parent's **effective CI status** for the same check and target.": the parent's own exact coverage is judged at run level by `attemptState`, so the excluded revision reports the status its parent reports; `jobs` qualifies only a later integrated snapshot

## Delivery and proof gates

Use the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for each proof, delegation and repair. Apply [AGENTS.md](../../../AGENTS.md)
to test selection and skill authoring. Before each delivery, run independent
post-change refactoring, repeat the affected proof, then commit and monitor
the published increment through the execution workflow. Local gate: run long
macOS checks on a fully awake machine on AC power under `caffeinate -s -i`.
The focused commands above assume the locked project dependencies. Run
static checks on changed contracts and their importers.

Slice-plan refinement was unnecessary. The range and attempt seam feeds one
observer, and the last slice closes the lifecycle and retires the obsolete
caller. No remaining slice-specific concerns were identified.
