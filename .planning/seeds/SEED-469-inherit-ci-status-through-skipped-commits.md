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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer or agent completing execution or wrap-up gets the applicable CI
status immediately when GitHub Actions excludes a published commit and its
parent's effective status is already known. This works across a chain of
planning, review, session, or closure commits and through completion recovery.
The receipt identifies both the revision being completed and the actual run
that supplies its status.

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

#### Proposed behavior

- Put skip inheritance in the shared CI completion decision, including
  execution handoff, final wrap-up, and resumed completion. For a revision
  proved excluded by the published push policy, its effective status comes
  from its parent's effective status. Continue on the target's first-parent
  history through proven exclusions to the applicable current attempt. Use
  the existing push policy reader and validate the relevant change range,
  check, event, and target. An unproven edge stops inheritance. Push filters
  apply to the published push range, which can contain more than one commit.
  [GitHub Actions push filter semantics](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#git-diff-comparisons).
- Keep exact attempts authoritative. A known green basis settles completion
  without a discovery wait, while a running basis supplies the real pending
  work and a failed basis supplies its source revision and verdict. Preserve
  actionable-failure ownership and acknowledgement, including when the basis
  belongs to another writer. A qualifying later integrated result can still
  supply its distinct evidence under the project's declared rules.
- Keep lookup and eligibility explicit. A missing run alone proves no skip.
  Unreadable history or policy, ambiguous push ranges, provider errors, and
  changes that require the check get the existing applicable result or a
  specific unresolved reason. Other providers need affirmative skip evidence
  before any inheritance.
- Retain the requested SHA, effective source SHA, workflow, run, current
  attempt, and exclusion evidence. Keep test and timing measurements attached
  to the run's own revision, consistent with
  [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#domain-concepts-and-relationships).

#### Acceptance examples

- On a target with integrated-state completion enabled, a green product push
  followed by several excluded pushes settles the last tip without another
  push or a ten-minute wait. Handoff and wrap-up agree, and recovery of an
  already published closure records the same source and retires the worktree
  once shutdown is confirmed.
- With a pending or failed current basis, a skipped tip reflects that
  attempt's state. A superseding rerun withdraws stale evidence, and a failure
  at the excluded tip itself remains actionable.
- A CI-covered intervening change or a config or workflow change that makes the
  basis inapplicable prevents borrowing an older green run. The receipt
  explains what evidence is missing. An actual later successful descendant
  remains eligible under the separate integrated-state policy.
