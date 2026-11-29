# Prove affected consumers before accepting a slice

**Source:** [Find and prove every affected consumer before a slice is accepted](../../seeds/SEED-010-learn-from-execution-retrospectives.md#prove-every-affected-consumer)

**Identity:** SEED-010#prove-every-affected-consumer

## Goal and scope

Choose local proof from the behavior the slice changes. A coordinator can accept
the observation, reuse applicable proof, or return the specific gap. Preserve
asynchronous CI and its final wait. The retrospective exemption is already a
separate decision. Historical product repairs are fixtures for evaluation.

## Current decisions and evidence

- [ODF-150 and its project evidence](../../../docs/maintainer/findings/ODF-150.md)
  supply the failures and controls. Its October 29 compact-handoff trial lost a
  discovery lead and increased combined effort despite saving review time.
  Compare discovery, implementation and review together.
- At preparation revision `0f709bc84`, the three consumer-trace scripts total
  369 lines. The real CLI tests passed 9/9 with the command below. They cover
  useful removed-literal and untouched stand-in discovery, malformed input,
  and output requirements such as one kind and disposition per matched file.
  A passing formatting assertion measures the old output contract. Preserve
  its useful discovery through the supported workflow when replacing it.
- The existing shared owner is
  [executable proof](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace).
  Delegation, return-report, post-change-refactor and wrap-up repeat parts of
  its search or evidence requirements. Inspect the delivery handoff too.
  Use the current focused runners, repository search and proof links before
  introducing any mechanism. One decision and one observation should survive
  all handoffs. Keep independent static, runtime and layout obligations when reached.
- [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  and [ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md)
  govern simplicity and one shared instruction owner.
  [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md) and
  [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
  govern matched comparisons and total cost. The current North Star topics
  concern Dashboard implementation; historical Dashboard cases supply evidence only.

## Local gate and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
in each brief and repair. For trace changes run
`npm run --silent lint -- --authored && node --test Distribution/tests/skills/dough-execute-plan/consumer-trace*.test.mjs`
or their maintained successor. Run the payload link and installation checks
when references or shipped files change. Per [AGENTS.md](../../../AGENTS.md),
run long macOS checks fully awake on AC under `caffeinate -s -i`.
Use ordinary independent refactor, focused proof, publication and overlapping CI.

## Ordered slices

### 1. Establish which proof choices lose a consumer

Type: Behavior
Status: planned

From the linked ODF-150 catalog, account once for every retained miss on a
known release containing 0.3.102 or later. Mark uncertain releases separately.
At each plan, discovery and acceptance step distinguish observed omissions,
incorrect exclusions and unknowns. Use the recorded parent revisions and
actual commands or returns where recoverable. Keep a compact case-to-source
table here during execution. Bound the first pass to the catalog and linked
evidence. If recovery outgrows a slice, divide by project before continuing.

Proof: Freeze representative inputs before trying alternatives. Include the
Changes only default (838), whole response and keyboard order (853), stale
ref reader (888), one runtime or cross-language consumer and a static check.
Use the recorded mismatches as assessor answers. Include the successful
out-of-directory importer and a clean unchanged-boundary reuse control.
Compare plain project search plus the affected runner with the current trace.
The result identifies which discovery aid pays for itself, what duplicate
work to delete, and the smallest affected suite when enumeration is unreliable.
An inconclusive comparison keeps dependent edits pending.

### 2. Select evidence from the changed behavior in one place

Type: Behavior
Status: planned

Replace the per-file disposition worksheet with the smallest discovery path
supported by slice 1. Retire the renderer and classification rules that serve
only that worksheet. Retain a smaller search helper only if the comparison
requires it. Update the shared proof rule and its direct callers together.
The plan names the affected behavior, the implementer supplies the observing
check, and the coordinator reuses that result or returns the missing purpose.
An unsearchable default or shared boundary calls for the smallest suite that
covers it. If an existing suite cannot observe the consequence, obtain a
discriminating check before acceptance.

Proof: Withhold the later CI verdict in the frozen default, enclosing-response
and state-reader cases. Verify selection of the affected journeys, both
response and tab-order checks, and a check that loses the landing choice on
the stale ref respectively. Recheck the runtime and static examples and the
known positive discovery leads. A neighboring green result leaves the gap
open. Run the real entry points for retained search behavior and update or
retire obsolete output assertions with their consumers.

### 3. Carry accepted proof through the remaining handoffs once

Type: Behavior
Status: planned

Replay a clean slice from planning through independent refactor and coordinator
acceptance, then a repair that changes what the consumer observes. Remove
residual instructions to regenerate or transcribe discovery and proof.
Reuse the original observation in the first case and obtain only the newly
owed observation in the second. Branch CI continues during the next slice.

Proof: Compare the old and candidate workflows on the same frozen cases.
All missed purposes must be selected and proved or explicitly held before
acceptance. Both clean controls must pass with no additional test commands
and no additional proof records. Show the removed responsibilities in the
scripts and the deleted instructions across all affected phases. Compare
total runtime guidance words, maintained trace logic including any relocation,
and combined preparation/review effort. Accept only a simpler result in both
guidance and scripts with equivalent or better discovery. If a case loses
a lead or shifts work to another phase, revise or discard the candidate.

## Evaluation after delivery

Record the response and first containing release at ODF-150. In the next
ordinary executions of that release in Open Dough and one client, count plans,
omitted-consumer failures, added local proof, repeated work and interruptions.
Include clean plans and record unknown costs. Future exposure establishes
effectiveness. Historical replay establishes only what it observed.

## Preparation assessment

The first slice bounds the unresolved choice about which search behavior to
retain. The next two slices have distinct observable outcomes: selecting
sufficient proof and carrying it through later handoffs without repetition.
No separate plan-refinement pass or remaining slice-specific concern.
