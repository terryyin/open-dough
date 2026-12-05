---
id: SEED-469
status: active
planted: 2026-12-05
planted_during: Investigation of the SEED-468 wrap-up timeout
trigger_when: selected from the product backlog
scope: one story
---

# SEED-469 — CI status for excluded commits

<a id="inherit-ci-status-through-skipped-commits"></a>

### Inherit CI status through commits excluded from CI

**Identity:** SEED-469#inherit-ci-status-through-skipped-commits
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/980-inherit-ci-status-through-skipped-commits/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"4fc5d58647101192138fc9a3c9721803faa2efd09e5019f157a08bc81a7fdad4","plan":"f5acd24f0002a2203363e53368953a97047f5cba7bea9e9c9c3b14f5bc23a4e0"}}
```

#### Goal

A developer or agent can ask for CI status at the published revision they
are completing. A commit excluded from CI inherits its parent's **effective
CI status** for the same check and target. The rule composes through any
number of proven exclusions. Once the source run has finished, its verdict
settles the CI question immediately.

#### Scope

The existing observation and completion commands answer for the requested
SHA. Execution handoff, Story Branch integration, final closure and recovery
all consume that answer. Scripts and agents give the command their usual
inputs and act on its receipt. The observer owns skip detection and waiting.
There is no need to find a parent, poll for a skipped build, or push again.

An exact attempt has its usual authority. Inheritance requires positive
evidence that the published push policy excludes the relevant changes.
Trace the target's first-parent history to the applicable current run,
including across other writers' excluded publications. Check the whole push
range, which can contain several commits. A missing run alone cannot
distinguish exclusion from delayed discovery. An uncertain range, unreadable
policy or provider, or a change requiring the check preserves ordinary
handling and its reason. Once exclusion is proven, an unavailable source
produces an explained gap without waiting for a run at the skipped SHA.
Custom CI needs its own affirmative evidence.
[GitHub Actions push filter semantics](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#git-diff-comparisons).

The receipt keeps the requested SHA, target, exclusion evidence and actual
source SHA, workflow, run and current attempt. Pending means the source run
is still pending. Failure identifies the failing source and preserves repair
ownership and acknowledgement. A later successful integrated result remains
eligible under the project's existing policy. Shutdown and retirement use
their existing gates. Test results and timing belong to the run that produced
them. Dashboard measurement changes, new provider protocols and workflow
trigger changes are outside this story.
[ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#domain-concepts-and-relationships).

#### Key examples

- CI passed at A. Three planning-only publications B, C and D follow with
  the same push policy. Asking for D returns success from A, even with
  integrated-state completion enabled and no later candidate. Handoff and
  wrap-up agree. Resuming an already published D returns the same basis and
  permits retirement after shutdown is confirmed.
- A is running when B and C are skipped. The observer follows A. If A
  fails, C reports A's failure. If A is rerun, the current attempt replaces
  the prior result. A failure owned by another writer remains visible with
  its source. Existing unread owned failures still require handling.
- A batch changes product code and ends in a planning-only commit. While
  its run is undiscovered, the tip cannot inherit an earlier green. A change
  to the selected check or trigger also invalidates incompatible evidence.
  An exact failure at the tip wins over an ancestor's green.
- A skipped commit has no test execution of its own. The receipt lets a caller
  complete on inherited success while showing that a proof obligation
  requiring a test at that exact SHA is unfulfilled.

#### Current behavior and cause

SEED-468 landed on `main` at `fdb467a30` and passed
[CI on push](https://github.com/terryyin/open-dough/actions/runs/47431283487).
Three single-parent commits followed: `313795270`, `c95a05031`, and the
accepted closure `897a73057`. Every edge changed only `.planning/**`, the
published workflow was identical, and GitHub listed no push run for any of
the three. The observer returned `undiscovered`, `no_candidate`, and a
ten-minute timeout with confirmed shutdown. The story had landed and its
Done record was published, but normal worktree retirement was held.

`trunk-closure-path-exclusion.mjs` recognizes one excluded edge and requires a
current successful same-target **push run** at its direct parent. A live
provider check returned evidence at `313795270` and no evidence at either
successor. Generic completion only sees an exact attempt or, under
`integratedStateCompletion`, a later successful same-target descendant.
Also, `ci-mailbox-complete.mjs` rejects the excluded-parent evidence when the
exact snapshot carries any integrated-state judgment, including an unresolved
one. Open Dough enables that policy. The direct-parent success fixture does
not enable it, so it does not exercise that interaction.

[SEED-423's exact-evidence change](https://github.com/terryyin/open-dough/commit/eb2bff466)
removed the earlier inferred `not_required` records and automatic ancestor
failure routing. [SEED-466](https://github.com/terryyin/open-dough/commit/a66fd1265)
then restored a direct-parent success case for Trunk Mode final closure.
[DD-684](../../DearDough.md#dd-684) records repeat timeouts for plan-only
execution-complete records, including Story Branch Mode.

<a id="ride-out-a-failed-inherited-source-read"></a>

### Ride out a failed read of the inherited CI source

**Identity:** SEED-469#ride-out-a-failed-inherited-source-read
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/983-ride-out-a-failed-inherited-source-read/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"e973985024cf598f7503371fd2677e084157450b1a77d2550fa44a7d95907e9a","plan":"abe4722c46411f8991e1c9f212459e4a083d7cc873887badd6872c5081bdc620"}}
```

#### Goal

A developer or agent completing a revision excluded from CI gets the source
run's verdict even when one provider read of that run fails. The CI tests
that describe a revision with no run of its own state when a parent's run
answers for it and when it does not.

#### Scope

Correction from the execution retrospective of
[Inherit CI status through commits excluded from CI](#inherit-ci-status-through-skipped-commits).
A failed read of the source attempt counts toward the observer's existing
consecutive-error tolerance, and persistent failure ends as unavailable
observation. A source attempt that is not the listed run on the selected
target and check stays an immediate explained gap. A saved inherited success
keeps one identity whoever registered its source. The older missing-run
tests name their precondition, and cases the excluded-revision range cases
already prove are removed. The trunk finish tests carry the name of what
they cover. Workflow triggers, the exclusion proof and the receipt's other
fields stay as delivered.
[Plan](../slice-plans/983-ride-out-a-failed-inherited-source-read/PLAN.md).
