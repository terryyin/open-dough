# Measure a stated bound first

**Identity:** SEED-010#measure-a-stated-bound-first

**Source:** [Measure a stated bound first](../../seeds/SEED-010-learn-from-execution-retrospectives.md#measure-a-stated-bound-first)

## Goal and scope

Let developers reconsider a costly design before they build more behavior on
it. Change how the planner orders work when a new design must meet a measured
acceptance limit. Keep the project's measurement method and final proof.
No benchmark tooling, new readiness check, changes to installed copies or
release work. The story's three-plan evaluation follows release. The
[Lizard case](../../../docs/maintainer/findings/ODF-651.md#evidence-2026-12-27-lizard-dd-506)
establishes the cost of discovering a miss late in one execution.

## Current decisions

Extend [Decompose slices](../../../Distribution/src/skills/dough-story-decomposition/references/problem-decomposition.md#decompose-slices)
(197 lines in the file). Both planning and refinement use it to order work.
Keep the instruction about constructing a plan there, in the planner's terms
under [ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md).
Use an ordinary Behavior slice whose observable result includes the comparison.
Leave existing baseline, proof conditions and reassessment rules in force.

## Premises observed at `3c94ea65f` in the preparation checkout

| Operation on the shared guidance | Result |
| --- | --- |
| Follow [Write the plan](../../../Distribution/src/skills/dough-slice-planning/SKILL.md#write-the-plan) for a replacement hook with a known workload, baseline and working timer. Put the first parser case in slice 1, further cases next and the first timing of the replacement in final acceptance. | [Premise checks](../../../Distribution/src/skills/dough-slice-planning/references/settle-decisive-premises.md) cover today's inputs and timer. The cost of a hook yet to be built is unknown. [Proof ownership](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md) protects the baseline and maps the final comparison, but this sequence still permits the late first timing. |
| Apply [Refine the plan](../../../Distribution/src/skills/dough-slice-plan-refinement/SKILL.md#refine-the-plan) to the same sequence with individually cohesive cases. Repeat with only a request for speed. | Both paths use the same slice boundaries and allow earlier learning. Neither requires the hook measurement first. With no bound, ordinary case ordering already works. |

These are planning decisions. No host-specific behavior or actual parser timing
is needed to settle them.

## Slices

### 1. Measure the chosen design before extending it

Type: Behavior
Status: done
Proof: Walk the examples below from the two planning entry points above and inspect the resulting slice order, proof and decision on a miss.

Behavior: When a new design must meet a stated measurable limit, the planner
puts the smallest working version that exercises the cost and its measurement
against the limit together in slice 1. The plan tells the executor what to do
before building dependent behavior if the measurement misses.

Use the [representative behavior review](../../../.agents/skills/author-open-dough-skills/SKILL.md#behavior-review)
under [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md).
Start with the late sequence above. Record the resulting first slice and
what work may proceed for each case.

| Input | Required observation |
| --- | --- |
| Less than 3% slowdown, two timings of the original proposal, replacement hook on every token | Move the first comparison into slice 1. Run the first working hook on the same workload as the baseline. Reject a baseline alone, timings of the original, or a stub that skips the per-token work. |
| Read the plan with a 3% result, then 2% | At equality the design misses. Hold dependent cases and reconsider it. At 2% they can proceed. Keep the finished parser's full comparison. |
| Replace the limit with “keep parsing fast”, then restore the limit but keep the existing design | Neither change alone mandates a first measurement. Preserve any required acceptance proof. |

**Local gate.** Run the review and `git diff --check`. Follow
[delivery](../../../.agents/skills/dough-execute-plan/references/deliver-the-change.md#deliver-the-change)
for refactor review, formatting, hooks and publication. Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Run any long macOS checks fully awake on AC under `caffeinate -s -i` per
[AGENTS.md](../../../AGENTS.md#failing-and-flaky-tests).

## Plan review

Slice-plan refinement was unnecessary. One ordering decision and its example
walkthrough fit one 15-active-minute slice. No slice-specific concerns remain.

## Execution

Story Branch Mode, Eimi-chan, publisher `dashboard-territory.local-open-dough`.
The established workspace `/Users/terryyin/git/open-dough/.worktrees/measure-a-stated-bound-first`
on `codex/measure-a-stated-bound-first` starts at `7203017986525a2620a1381a4041b3eed7ee39bb`.
Integration checkout `/Users/terryyin/git/open-dough`. Claim `f950984dbc154554a8e9148673a35bc17e37ebad`
accepted on `origin/main` and `origin/codex/measure-a-stated-bound-first`.
Trunk claim CI unobserved.

GitHub Actions `ci.yml` (CI), Codex observer in this checkout,
`ci-watch-execution:terryyin/open-dough:codex/measure-a-stated-bound-first:eimi-1030-003c2593`,
coordinator `eimi-1030-003c2593`, directory `/tmp/dough-ci-501/watch-6RlIK2`,
PID 87888, session 78407, cell `g17:10`.

### Slice 1 proof

Both Write the plan and Refine the plan now move the replacement hook's
first comparison from final acceptance into the first working parser case.
Run the same workload with and without per-token work. Neither a baseline,
two timings of the old proposal nor a stub measures the replacement.
A 3% slowdown misses the strict limit and holds dependent cases for a design
review. At 2% they may proceed. The finished parser still needs its full
comparison. With only a wish for speed or an unchanged design, the first
parser case can keep its place without a mandatory early timing.

Representative review passed for both entry points. `npm run --silent lint -- --authored && git diff --check`
passed. Independent refactor review found no changes needed.

Slice 1 published as `bbea834ac966b0f2c9027fbd92f079bf906f5d37` on
`origin/codex/measure-a-stated-bound-first`. The retrospective confirmed the
single shared rule and both planning paths. The guidance change used the
representative review under ADR 0005. No end-to-end scenario drives this
planning decision. Process review recorded the startup read at ODF-264.

## Execution complete

Product advice: No change. The walkthrough distinguishes an early comparison
from final-only timing. Whether this avoids discarded work remains for the
three-plan evaluation after release at ODF-651.
