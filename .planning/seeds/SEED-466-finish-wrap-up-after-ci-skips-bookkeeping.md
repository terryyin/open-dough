---
id: SEED-466
status: active
planted: 2026-12-04
planted_during: review of the main CI diagnostic repair
trigger_when: selected from the product backlog
scope: one story
---

# SEED-466 — Finish wrap-up after CI skips bookkeeping

<a id="finish-wrap-up-after-ci-skips-bookkeeping"></a>

### Finish wrap-up when CI skips a bookkeeping-only commit

**Identity:** SEED-466#finish-wrap-up-after-ci-skips-bookkeeping
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/974-finish-wrap-up-after-ci-skips-bookkeeping/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"089f676c9856fe03f6b565d0b51dfdf158b8148e7a0b97f85ac31f6fcb7553fb","plan":"2f2fd21c3920856729490e55a56bec26d78cb40d86775424265fd9ce3ec4d738"}}
```

#### Goal

A developer can finish Trunk Mode wrap-up and retire the owned worktree and
branch when GitHub Actions skips the final bookkeeping commit under the
published push path policy and the same check passed on its direct parent on
the authorized trunk. The completion receipt names the closure revision and
the parent revision, run and attempt that supplied the evidence. The developer
can close the session without a push solely to trigger CI.

#### Scope

- Use the selected workflow's push path policy at the accepted closure and
  account for every path changed from its direct parent, including deletions
  and both ends of a rename. Require current successful push evidence for that
  parent on the same repository, workflow and target. Missing run discovery
  alone gives no assurance that the closure was excluded.
- Keep the existing handling of exact attempts, later validated trunk states,
  actionable failures, completion bounds, observer shutdown and ownership.
  Unavailable or ambiguous evidence leaves the existing completion path in
  charge. GitHub Actions Trunk Mode closure is the supported case for this
  increment. Story Branch integration, custom CI adapters and ordinary
  increment completion are outside its delivery scope.
- Keep CI history and Dashboard proof attached to the revision that ran. The
  wrap-up receipt can use the parent as evidence while the closure has no
  exact run, verdict or timing entry.

#### Key examples

- The [main CI repair passed at f23540f0e](https://github.com/terryyin/open-dough/actions/runs/47279288467).
  Its direct child `4b04dc2e3` changed only CI-excluded planning records and
  had no `CI` push run on `main`. With those facts, finishing the accepted
  closure cites the parent run and attempt, confirms shutdown and retires the
  clean, owned worktree and branch without republishing the closure or pushing
  to trigger a check.
- If the closure changes a CI-covered file, the workflow policy cannot
  establish exclusion, or the parent's current attempt is pending, failed,
  or for a different target, the closure stays on the ordinary completion
  path. An exact closure failure or other actionable failure owned by this
  execution still holds retirement and follows the existing repair path.

#### Related evidence

- [SEED-423 wrap-up follow-up decision](https://github.com/terryyin/open-dough/blob/0b4c8353d05f59078ec20b68c7e000c11367345d/.planning/slice-plans/953-report-a-missing-exact-run-without-inferring-coverage/PLAN.md#L333-L340)
- [ODF-334](../../docs/maintainer/findings/ODF-334.md)
- [ADR 0008 on proof and the measured revision](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#domain-concepts-and-relationships)
