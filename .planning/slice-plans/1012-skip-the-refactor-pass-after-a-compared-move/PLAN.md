# Skip the refactor pass after a compared move

**Identity:** SEED-010#skip-the-refactor-pass-after-a-compared-move

**Source:** [Skip the refactor pass after a compared move](../../seeds/SEED-010-learn-from-execution-retrospectives.md#skip-the-refactor-pass-after-a-compared-move)

## Goal and scope

Save developers a redundant refactor pass when the coordinator has already
accepted a line-by-line comparison covering the whole move. Preserve proof
acceptance, the coordinator's checks and the reason retained at delivery.
Leave other skip reasons unchanged. No new comparison tool, mandatory diff
step for other work, release or change to installed copies. The five-slice
evaluation in [the story](../../seeds/SEED-010-learn-from-execution-retrospectives.md#skip-the-refactor-pass-after-a-compared-move)
follows release. The [Lizard observations](../../../docs/maintainer/findings/ODF-141.md#assessment-2026-12-27)
explain why to try this change.

## Current decisions

Extend the coordinator's existing [delivery classification](../../../Distribution/src/skills/dough-execute-plan/references/deliver-the-change.md#deliver-the-change)
in step 1. Step 2 already accepts a retained disposition. The
[refactor agent](../../../Distribution/src/skills/dough-post-change-refactor/SKILL.md#discover-scope)
reviews earlier dispositions when called, so it cannot decide whether to
launch itself. Keep one rule for all hosts, written for the executing agent
under [ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md).

## Premises observed in the preparation checkout at `f04765f31`

| Operation and inputs | Observed result |
| --- | --- |
| Walk [Execute Plan](../../../Distribution/src/skills/dough-execute-plan/SKILL.md) steps 4–5 through delivery steps 1–2 for a first product function move with only required import edits, accepted proof and comparison, and no candidate. | None of the listed skips covers this diff. The coordinator must request a fresh pass and wait for `## REFACTOR COMPLETE`. This fails the first example below. |
| Repeat with a changed caller, missing comparison or duplicate at the destination. Then try a records-only plan edit with no candidate. | Each product case requires the pass. The duplicate goes in the brief. The plan edit proceeds with a retained reason in place of the marker. The existing skip route already works. |

These are decisions from applying the shared guidance, with no host-specific
operation left to establish. `wc -l` on the delivery reference returned 151.

## Slices

### 1. Skip a fresh pass for an accepted move that clears review

Type: Behavior
Status: done
Proof: Walk the cases below against the changed guidance and record each decision and reason.

Behavior: After proof acceptance, classify the entire uncommitted change.
When the comparison accounts for every change as necessary to move the code,
and the usual acceptance read and product search reveal no candidate or
uncertainty, retain the skip and its reason at the delivery boundary.
A change elsewhere in the slice can invalidate that conclusion.

Use the [behavior review](../../../.agents/skills/author-open-dough-skills/SKILL.md#behavior-review)
under [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md).
Start at the same execution steps as the baseline. For each row, identify
the evidence the coordinator checked, whether to dispatch, and what lets
delivery proceed. Read through step 2 to catch a skip that still demands a
completion marker.

| Change to review | Required observation |
| --- | --- |
| Move a function to a new file. The accepted line comparison shows only required imports changed. The coordinator finds no candidate. | Skip the fresh pass, retain why the comparison suffices and proceed without the marker. |
| Same comparison for the function, but its caller also changes a condition. | Request a fresh pass and require its completion. |
| Same move with green tests and a claim of equivalence but no accepted comparison, or an unexplained difference. | Request the pass even if the move looks small. |
| Clean comparison, but the product search finds duplicate logic at the destination. | Request the pass and name the candidate. |
| Only a plan record changed and checks are clear. | Keep the existing skip without requesting a comparison. |

**Accepted proof.** Walked from Execute Plan steps 4–5 through delivery
steps 1–2 of the changed guidance.

| Change | Evidence checked | Decision and what lets delivery proceed |
| --- | --- | --- |
| Compared function move, imports only | Accepted line comparison over every code change, acceptance read, product search | Skip. The retained reason names the comparison and step 2 needs no marker. |
| Same move, caller condition changed | The comparison shows an edit the move does not require | Pass, then `## REFACTOR COMPLETE`. |
| Green tests and claimed equivalence, or an unexplained difference | No accepted comparison confirms the move | Pass, then the marker. |
| Clean comparison, duplicate at destination | Product search now covers moved code and finds a candidate | Pass naming the duplicate, then the marker. |
| Plan record only | Records rule and candidate check, no comparison asked for | Skip with the existing reason. |

The independent refactor pass made one wording edit: a code move became its
own list item so it cannot read as part of state removal. The first case and
state removal were walked again after it. `git diff --check` was clean.

**Local gate.** Use the review above and `git diff --check`. Follow
[delivery](../../../.agents/skills/dough-execute-plan/references/deliver-the-change.md#deliver-the-change)
for independent refactoring, formatting, hook checks and publication.
Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Run any long macOS checks fully awake on AC under `caffeinate -s -i`
per [AGENTS.md](../../../AGENTS.md#failing-and-flaky-tests).

## Execution complete

Product advice: no change. The five-slice evaluation waits for the first
release and moves to ODF-141 at wrap-up.

## Plan review

Slice-plan refinement was unnecessary. One guidance decision and its short
review fit one 15-active-minute slice. No slice-specific concerns remain.
