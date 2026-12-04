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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer can finish Trunk Mode wrap-up and retire the worktree and branch
when CI excludes the final bookkeeping commit and the same check passed on its
parent. The completion receipt identifies the closure revision and the
revision and run that supplied the evidence.

#### Scope

- Use the published CI path policy to verify that the entire change from the
  validated parent to the closure is excluded for the same check on the same
  target. Require a current successful parent attempt and no outstanding
  actionable failures. Preserve the existing completion rules when the
  exclusion or evidence cannot be established.
- Keep the CI history and Dashboard proof attached to the revision that ran.
  The closure has no run of its own. The parent run can satisfy the wrap-up
  gate without creating a run, verdict, or timing entry for the closure.

#### Key examples

- The [main CI repair passed at f23540f0e](https://github.com/terryyin/open-dough/actions/runs/47279288467).
  Its direct child `4b04dc2e3` changed only CI-excluded planning records and
  had no run. In this case, wrap-up cites the parent run, confirms shutdown,
  and retires the clean, owned worktree and branch without another push.
- If the closure changes a CI-covered file, the published path policy cannot
  establish exclusion, or the parent's current attempt is pending or failed,
  the parent-based completion rule does not apply. An actionable failure on
  the closure continues through the existing repair path.

#### Related evidence

- [SEED-423 wrap-up follow-up decision](https://github.com/terryyin/open-dough/blob/0b4c8353d05f59078ec20b68c7e000c11367345d/.planning/slice-plans/953-report-a-missing-exact-run-without-inferring-coverage/PLAN.md#L333-L340)
- [ODF-334](../../docs/maintainer/findings/ODF-334.md)
- [ADR 0008 on proof and the measured revision](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#domain-concepts-and-relationships)
