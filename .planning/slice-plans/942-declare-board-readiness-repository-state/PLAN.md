# Declare Board readiness repository state through MakeMe

**Identity:** SEED-353#declare-board-readiness-repository-state
**Source:** [Declare Board readiness repository state through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-board-readiness-repository-state)

## Goal and scope

Make the Git facts that explain Board readiness, plan links and supplier-driven
Start eligibility visible in the arrangement of their maintained tests. Use the
source story's three examples and preserve each journey's independent
observations. The affected supplier fixture also feeds the story-reference
catalog retry journey. Its Done records, retry behavior and transport stay owned
by the existing journey. Generic runtime transport and Review histories are
outside this migration.

## Current decisions

- Reuse `makeMe.aRepository` and its `storyStates` overlay for assessments.
  The overlay renders the state with the production encoder against the
  revision's resulting canonical and plan bytes. Use the existing
  `queuedReadyRepository`, `queuedSeedWithDependencies` and
  `aSupplierAgreement` for startup histories. Give each distinction one owner
  in the repository facts. Keep stored assessment bytes when the case changes
  the basis, and apply agreements before assessing a fixture that has reviewed
  them. Deliberately broken records remain literal bytes. [Revision files](../../../Distribution/tests/support/repository-revision-files.mjs) · [Queued repository](../../../Distribution/tests/support/queued-repository.mjs) · [ADR 0001](../../../docs/adrs/0001-ubiquitous-language-accepted.md) · [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
- Reuse `materializeRepository`, the committed origin and `startOriginTest`.
  The latter already provides the same Playwright fixture and prepared
  installation as `storyDependencyFixture`. Keep the current origin mode in
  each journey. A case that advances a displayed snapshot still advances it at
  the observed step, and real startup must fetch its own bare origin. Retain
  only data declarations and page-object operations when removing the scoped
  publication, CLI and re-export wrappers. Put necessary writer calls and
  narrow I/O at the owning journey or reuse an existing harness. No shared
  repository builder change is needed. [Materializer](../../../Distribution/tests/support/repository-fixture.mjs) · [Committed origin](../../../dashboard/test-support/committedOrigin.ts) · [Start fixture](../../../dashboard/test-support/support/startOriginTest.ts) · [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
- Board membership arrives before enrichment. The Board interprets the
  published canonical record and agreed plan at the pinned revision. Local
  dirty bytes are meaningful in the isolation example. Plan-only publication
  must leave them unpublished. Avoid the all-staging revision helper on a
  checkout with that intentional dirty file. Keep held reads, clock advancement,
  keyboard input and retrying assertions at their existing observation points.
  Preserve Playwright for these full journeys and Vitest for existing unit
  readers. [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state) · [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads) · [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows) · [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
- Compare the current and delivered arrangements of the two-of-five Board
  detail and the waiting-to-satisfied Backlog Start case. In each, trace the
  initial assessment, its inputs, the later revision and the independent
  assertion. Keep a change when the case exposes those facts with fewer
  setup-only file/Git/CLI steps after accounting for shared data and harness
  complexity, with equivalent observations and isolation. Record the two
  before/after readings alongside the focused proof, including any remaining
  indirection and its purpose. The comparison concerns fixture reading and
  maintenance effort. [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md)

## Ordered slices

### 1. Board detail reads declared readiness and plan progress

Type: Behavior
Status: done

Behavior: From declared Open Dough and Doughnut snapshots, opening the Board
shows membership before enrichment, then labeled readiness, recorded purpose
and pinned facts. The main journey sees zero of five complete, then two of
five with accepted evidence after a plan-only publication. A dirty seed marker
stays unpublished, and planless and legacy stories keep their own labels.

Approach: Keep the existing mostly declarative starting files and assessment
overlay. Put initial project revisions and the progress file data at the
arrangement boundary, use the materializer's named revisions, and remove
fixture re-exports as their callers migrate. Keep the plan-only publication
at the existing point and the dirtiness in the checkout that backs its reads.
Preserve the read-count assertions before and after opening detail.

Proof: `stories/story-readiness.spec.ts` checks the two pinned inputs, one
canonical read per file, detail without extra reads, plan progress and local
edit invisibility, and switches to the Doughnut history. Recheck its shared
fixture callers with the readiness selector below.

Delivered proof: the `'stories/story-readiness'` selector (3 files) passed
with authored lint, and the dashboard typecheck passed. The consumer trace
reached only those specs. Two-of-five reading: before, a flag-selected builder
hid the initial revision and dirty edit, and a callback published the plan.
After, the journey declares the initial revision, names the dirty edit and
commits only the plan path at the observed step. Both have four setup-only
file/Git operations and two revision advances. The flag-selected builder and
publication callback are gone. Remaining indirection: `readinessRepo`
materializes, registers cleanup and holds the moving revision. The detail
helper advances repository and origin at the observed step. Kept for those
two fewer harness layers with the same observations.

Learning: a later trunk revision cannot be declared ahead in a journey that
serves its integration checkout. `publishBranch` leaves a checked-out branch
alone, so the origin serves the last declared revision. The materializer's
revision commit also stages everything. Later publications therefore stay
path-scoped commits at their step unless the starting checkout is the final
revision.

### 2. Board refresh reads changed assessments and gaps

Type: Behavior
Status: done

Behavior: After a pinned Ready or Not ready record is displayed, publishing
changed shared seed context leaves its judgment and adds the changed indication.
Reviewing the new content with the CLI clears it. A conflicting Taken plan,
a failed read, a stale snapshot, a late response from a prior project and
malformed or legacy bytes retain their existing distinct outcomes.

Approach: Declare changed seed and conflicting membership as repository
facts. At the relevant steps, publish only the intended paths and keep the
real `read-state` and `record-state` replay for fresh assessment, including
both judged stories. Move scoped transition code out of
`storyReadinessPublications` and `storyReadinessGaps` as the consuming steps are
migrated. Keep the prior revision and request observations independent of the
fixture. In the accessibility journey, keep removal and restore publications
after the original focus, from the declared membership changes.

Proof: `stories/story-readiness-gaps.spec.ts` exercises the two readiness
judgments, plan and seed read gaps and refresh recovery. The first journey in
`stories/story-readiness-accessible.spec.ts` observes identity focus and
announcements after removal and restore, and keeps its keyboard, narrow zoom
and surface assertions.

Delivered proof: the `'stories/story-readiness'` selector passed with
authored lint, and the dashboard typecheck passed. Conflicting and agreeing
memberships are now declared data that `publishOpenDoughMembership` commits
alone. The three membership wrappers and the gap helpers' publication
callbacks are gone. The changed seed stays a path-scoped commit at its step
because its committed bytes include rendered state blocks. The CLI review
replay stays real.

### 3. Queued plan navigation reads declared associations

Type: Behavior
Status: done

Behavior: A queued story's plan link follows the current pinned canonical plan.
Unsupported layout, a path escaping the repository, and planless/backlog
disagreement preserve their distinct navigation and progress outcomes.
A retained association holds keyboard focus during enrichment and a removed
one returns focus to the card.

Approach: Declare the initial canonical-only association and changed plan
and backlog bytes. Keep each transition after the preceding observation.
Retain the real writer where the journey relies on adding or removing its
canonical association through that writer. Preserve the corrupted path as
persisted bytes, which the writer will not create. Retire scoped setup from
`queuedPlanGaps`, `queuedPlanFocus` and the CLI wrapper when their remaining
callers have migrated. Keep link and focus controls in the existing page objects.
`queuedPlanGaps` still writes the agreeing membership inline; reuse
`agreeingMembership` and `publishOpenDoughMembership` from
`storyReadinessPublications`.

Delivered proof: the `'stories/story-readiness'` selector passed with
authored lint after the refactor, and the dashboard typecheck passed. Every
readiness journey now materializes the one canonical-only description,
`openDoughReadinessRepository`. The main journey still names its unpublished
seed edit. The flag-selected builder variant and the queued disagreement's
duplicated Taken link are gone. In-journey association, layout and
disagreement changes stay path-scoped commits at their step. The real
`recordState` writer still adds and removes canonical associations.
`queuedPlanFocus` and `storyReadinessCli` keep their callers.

Proof: The queued association journey in `stories/story-readiness-gaps.spec.ts`,
the focus journey in `stories/story-readiness-accessible.spec.ts`, and the
initial canonical/agreeing association and keyboard observations in
`stories/story-readiness.spec.ts`.

### 4. Supplier disclosures read declared agreements

Type: Behavior
Status: done

Behavior: The consumer discloses waiting and decision-needed agreements.
Resolution publishes an evidence link and reduces the blocker count while
preserving the distinct readiness judgment. Malformed and unread dependency
facts restrict execution while refinement remains available.

Approach: Use the shared Start fixture and named initial revisions. Keep the
post-observation agreement updates, actual origin pushes, focus and evidence-link
checks, literal malformed bytes and held reads. Keep Story B's resolution while
Story C still needs a decision. After both are satisfied, retain the separate
Not ready refusal at the installed Start.

Proof: The disclosure/resolution case in `stories/story-dependencies.spec.ts`,
plus `stories/story-dependencies-touch.spec.ts` and
`stories/story-dependencies-malformed.spec.ts`.

Delivered proof: the dependency, card-inspection and catalog-retry selector
passed with authored lint and a strict proof record (6 tests). The three
dependency specs take `test` from the Start fixture. Disclosure and malformed
cases publish through `publishOrigin`. The touch case keeps its non-following
origin. Story B and C resolutions keep the real `update-dependency` writer,
which preserves the stored assessment bytes. The Start fixture pushes every
named revision before the test, so it has slice 1's later-revision limit.

### 5. Supplier references reach the declared story

Type: Behavior
Status: done

Behavior: When two suppliers share a canonical seed, each reference reaches
its own story. Following a supplier reference can open its detail without
moving the active story selection. Retry after a failed catalog read reaches
the named Done supplier and reads only the relevant records.

Approach: Declare the referenced supplier, anchor and starting revisions.
Move the shared data consumers off the old fixture entry. Keep the existing
Done-catalog failure and recovery, clock and reads as the retry journey's proof.

Proof: The same-seed case in `stories/story-dependencies.spec.ts`,
`stories/story-card-inspection.spec.ts` and
`navigation/story-reference-catalog-retry.spec.ts`.

Delivered proof: the plan's combined selector passed with authored lint and a
strict proof record (15 tests), and the dashboard typecheck passed. After the
refactor, the dependency selector passed again (6 tests). The same-seed case
now declares both suppliers, their anchors and waiting agreements as its
starting origin. That replaces a revision publication, a CLI dependency
write, a commit and push, and a checkout origin. The real `update-dependency`
writer stays covered by the disclosure case. Card inspection and catalog retry
moved off the dependency fixture entry. `secondInSeedB` and
`suppliersInOneSeed` are retired.

### 6. Backlog and Taken Start eligibility read reviewed agreements

Type: Behavior
Status: done

Behavior: A Ready consumer with one waiting supplier is visibly blocked.
Publishing satisfaction restores the Ready badge and Backlog Start eligibility.
The published assessment record remains byte-for-byte the same.

Approach: Declare the starting waiting agreement before the Ready assessment
through the existing repository renderer. Declare the Taken variant with its
plan in backlog facts, following the existing setup's membership and history.
The setup-only `recordAssessed` and Take calls leave these two cases. Preserve
the real later resolution with the initial published SHA as evidence, and
compare the stored assessment before and after independently of the input.

Proof: Both journeys in `launches/start-eligibility.spec.ts` retain the
badge and eligibility assertions and the Backlog record/read comparison.

Delivered proof: the plan's combined selector passed with authored lint and a
strict proof record (15 tests), and the dashboard typecheck passed. After the
refactor, both launches specs passed again (3 tests), and so did a Distribution
`takeRevision` consumer. Waiting-to-satisfied reading: before, the journey
recorded the waiting agreement through three CLI steps and the Ready review
through three more. It committed and pushed, read the checkout seed and
published a checkout origin. That was about nine setup-only steps through
three harness layers, and the assessment's inputs were visible only in CLI
argument builders. After, the journey declares `waitingOnB`, and the overlay
records Ready over the agreement's bytes. The journey makes one `publishOrigin`
call before observing. Satisfaction stays a real `update-dependency` write
with the initial SHA as evidence. The assessment comparison reads the
published origin bytes at both revisions. The Taken variant declares its
membership through `takenBacklog`, now shared with `takeRevision`.
`takeConsumer` is retired.

### 7. Installed Start reads the blocker published after render

Type: Behavior
Status: done

Behavior: After the Board shows a Ready card with Start enabled, a supplier
blocker is published and the card is deliberately left at its earlier
snapshot. Clicking Start makes the installed command fetch the new agreement
and refuse before claim or native launch.

Approach: Preserve the actual `origin.publishRevision` and subsequent installed
start. Use the same declared agreement data as the Board tests and the existing
synthetic host observer. Remove the retired fixture entry and any scoped
setup-only CLI helpers or re-export shims once the consumer trace is clear.

Proof: `launches/agent-launch-start-dependencies.spec.ts` checks the reason,
condition, no agent profile, no native launch call and no reporting record.
Re-run each relocated consumer if the last cleanup changes its imports.

Delivered proof: the plan's combined selector passed with authored lint and a
strict proof record (15 tests), and the dashboard typecheck passed. The
journey takes the Start fixture and publishes through `publishOrigin`. The
retired `storyDependencyFixture` test entry is removed. The CLI and publication
helpers that remain are in-journey writers for later revisions. Their callers
are the dependency, eligibility and readiness journeys, and the queued-plan
helpers.

## Execution complete

Product advice: no product change. Remaining SEED-353 plans (939–941) should
apply slice 1's learning before relying on named later revisions. A journey
that serves its integration checkout, or the Start fixture, cannot declare a
later trunk revision ahead, so post-observation publications stay
path-scoped commits at their step. Add a builder fact for a checkout that
stays behind trunk only if those executions repeatedly need it.

## Proof selection and consumer trace

Run the installed consumer trace on the candidate before editing a shared
contract or accepting its removal. At `743c03ead`, the trace for
`storyReadinessFixture`, `storyReadinessCli`, `storyReadinessPublications`,
`storyDependencyFixture`, `queuedPlanNavigation`, `queuedPlanFocus`,
`queuedPlanGaps`, `recordAssessed`, `twoDependencies`, `publishDependencies`,
`storyStateRecord`, and `suppliersInOneSeed` reached the ten E2E specs below.
The readiness and dependency support imports are covered through their owning
journeys above. The matched SEED-342 Done entry and plan are historical proof
or planning text. Frontend card/navigation tests supply typed entry data and
have no path through these Git fixtures. The Codex and phase Start suites use
a distinct, already declared changed-review history. Those consumers are
outside the fixture effect. If shared renderer, harness or reader changes
become necessary, re-trace their exports and indirect callers before extending
the proof selection.

Choose these focused commands by touched consumers. Shared fixture changes
run the full reached selection, since these tests consume the same data and
the combined baseline took about 32 seconds in the runner.

```sh
caffeinate -s -i npm run --silent test:e2e -- 'stories/story-readiness' --workers=2
caffeinate -s -i npm run --silent test:e2e -- 'stories/story-(dependencies|card-inspection)' navigation/story-reference-catalog-retry.spec.ts --workers=2
caffeinate -s -i npm run --silent test:e2e -- launches/start-eligibility.spec.ts launches/agent-launch-start-dependencies.spec.ts --workers=2
caffeinate -s -i npm run --silent test:e2e -- 'stories/story-(readiness|dependencies|card-inspection)' launches/start-eligibility.spec.ts launches/agent-launch-start-dependencies.spec.ts navigation/story-reference-catalog-retry.spec.ts --workers=2
```

## Decisive premises

Observed in the owned checkout at `743c03eadfb6` on 2026-12-02 with Node
24.21.0, npm-installed dependencies, cached Chromium, Playwright's real
local Git fixtures and source-installed start, on awake macOS on AC power
with two workers. Baseline used the last command above with
`OPEN_DOUGH_E2E_PROOF_RECORD` set, selected 15 tests in 10 files, and passed
runner and strict verdicts. No preparation observation changed fixtures or
assertions.

| Slice | Consuming operation and observed baseline result | Discrimination result |
| --- | --- | --- |
| 1 | The committed origin serves the pinned seed and plan. Enrichment applies the shared state reader and plan interpreter. The main readiness journey sees the Ready detail, zero then two completed slices, and no dirty marker after plan-only publication. | Returning zero from `recordedCompleteCount` left both done rows and their evidence present. The detail assertion expected two and received zero. |
| 2 | The same reader compares the assessment basis after the changed seed reaches the Board. Both judgments gain the change badge, then the CLI's newly published review clears it. The other gaps journey reaches the retained snapshot, failed reads, late prior project and Doughnut cases. | Suppressing `changedSinceReview` in the shared reader failed the change badge assertion at the changed snapshot. |
| 3 | Board enrichment resolves the plan beside the canonical seed and detail links the pinned file. The association and focus journeys run through the plan change, invalid/unsupported cases and focus return. | Giving the changed queued record the old plan path at link construction failed the href assertion. It still named the new revision but pointed to the old plan. |
| 4 | The shared dependency reader consumes the pinned canonical seed. Board detail distinguishes waiting, decision-needed, satisfied and unavailable facts and resolves supplier evidence. | Appending `.wrong` to the evidence path let the resolved agreement display at the new revision. The exact link assertion detected the wrong path. |
| 5 | Board detail resolves distinct anchors from one seed, opens the referenced detail without taking selection, and follows the named Done reference after retrying the catalog. The read set excludes expired records. | Removing the supplier anchor at link construction failed the href assertion for Story B. Changing the shared fixture also keeps both other reference journeys in the focused selection. |
| 6 | The Board derives eligibility from the pinned assessment and agreement. The Backlog and Taken journeys see the blocker and then Ready after satisfaction. Backlog Start enables and its raw assessment stays equal. | Treating the only dependency as still blocking after satisfaction failed both restored Ready assertions. |
| 7 | The installed command fetches the real fixture origin independently of the Board snapshot. It refuses the new agreement before claim, reporting record or synthetic host launch. | Skipping the fetched dependency read in the installed command failed the expected refusal assertion after Start settled. |

The discrimination run used the combined E2E selector above with
`--grep 'labeled preparation|changed and conflicting|queued plan navigation|disclose blockers|becomes startable|green badge waits|blocker published after'`
and the same two-worker profile. Seven cases failed at the named assertions
with the temporary changes active. All 15 passed the same baseline command
after restoration. The clean runs cover later steps and other journeys. This
is pre-change proof in the local runner profile. For the same-seed href,
`caffeinate -s -i npm run --silent test:e2e -- stories/story-dependencies.spec.ts --grep 'two suppliers sharing one seed' --workers=2`
failed the pinned `#b` assertion with the anchor removed and passed after
restoration.

## Planning review and local verification

Slice-plan refinement split supplier disclosure and reference navigation into
independent proof loops. The other boundaries were retained. Seven slices fit
the eight-slice limit and are sized for 15 active minutes each through reuse of
the existing repository description, materializers and proof entry points.
No remaining slice-specific concern was identified in this profile.

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Apply the installed MakeMe and page-object selection before test edits, keep
default timeouts, and never use `test.slow()`. Keep long macOS checks on a fully
awake machine on AC power under `caffeinate -s -i`. Delegated focused proofs
start with `npm run --silent lint -- --authored &&` before their runner. Use the
[consumer-trace and proof procedure](../../../.agents/skills/dough-story-refinement/references/executable-proof.md)
for any shared changes. If an affected test file exceeds the 250-line check as
data or steps move, separate cohesive journeys and keep their same selectors
or update the proof commands with the move. Run broader checks only for the
consumers their changes reach.
