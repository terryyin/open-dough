---
id: SEED-319
status: active
planted: 2026-11-12
planted_during: SEED-316#select-and-copy-terminal-text-on-mobile execution, whose loaded local runs missed 5 s observations in landed-CI and Intent CI checks no story owned
trigger_when: SEED-287#fit-dashboard-journeys-in-default-timeout has landed, or a landed-CI or Intent CI Done/prior-build check misses a 5 s observation under load
scope: story
---

# SEED-319 — Landed CI follow-up checks hold their observations under load

## Why this matters

During [Select and copy text in the Dashboard terminal on mobile](https://github.com/terryyin/open-dough/blob/ebaf16f6336d2d9111f95984b907a006b67f3c04/.planning/seeds/SEED-316-mobile-terminal-text-selection.md#select-and-copy-terminal-text-on-mobile)'s execution, under local load 30–50 from other worktrees,
these checks missed their 5 s observations on the base revision as well as on
the story branch, so the misses predate that story:

- `landed-ci-repeat-reconciliation` (lines 26, 57, 92),
  `landed-ci-follow-up-reading` (54, 134),
  `landed-ci-repeat-receipt-boundary` (56, 96)
- `landed-ci-history-comparison-run:22`,
  `landed-ci-scope-build-provenance:40`, `landed-ci-scope-later-build:44`
- `intent-scope-prior-build-average:41`,
  `intent-ci-done-reference-lifecycle:11`, `intent-ci-done-prior-build:33`,
  `intent-ci-done-prior-provenance:16`

Line numbers are from `main` at `c13bd4a06`. The landed-CI specs are under
`dashboard/backend-tests/intent/`, the `intent-*` specs under
`dashboard/tests/intent/`. Since SEED-334 (`64f15182b`),
`intent-ci-done-prior-build` and `intent-ci-done-prior-provenance` are E2E Test
workflows in `e2e/intent/` (`npm run test:e2e`).
`intent-ci-done-reference-lifecycle` is now the Dashboard Frontend Test
`dashboard/frontend-tests/intent/intent-ci-done-reference-lifecycle.spec.ts`
(`npm run test:dashboard:frontend`).

[Select and copy text in the Dashboard terminal on mobile](https://github.com/terryyin/open-dough/blob/ebaf16f6336d2d9111f95984b907a006b67f3c04/.planning/seeds/SEED-316-mobile-terminal-text-selection.md#select-and-copy-terminal-text-on-mobile)'s report recommended adding them to
[Make dashboard journeys fit the default timeout under load](https://github.com/terryyin/open-dough/blob/3d0246825ae7a03cc0c0b7b2076c4b1cce7d531c/.planning/seeds/SEED-287-dashboard-journeys-within-default-timeout.md#fit-dashboard-journeys-in-default-timeout), whose in-flight repair
around `ciFollowUpScenario`/`ciFollowUpPriors` addresses the same miss: a
current receipt observed before its predecessor builds' proof has been
collected. On 2026-11-12 Terry approved that recommendation on condition that
the receiving story is not already picked up. [Make dashboard journeys fit the default timeout under load](https://github.com/terryyin/open-dough/blob/3d0246825ae7a03cc0c0b7b2076c4b1cce7d531c/.planning/seeds/SEED-287-dashboard-journeys-within-default-timeout.md#fit-dashboard-journeys-in-default-timeout) was Taken and being
executed, so this story holds the checks until that repair lands.
[Speed up landed CI repeat checks](https://github.com/terryyin/open-dough/blob/4eb1f6a74f42111c185be8521dbbd6d36f411d5f/.planning/seeds/SEED-314-landed-ci-repeat-checks.md#speed-up-landed-ci-repeat-checks) owns the automatic-repeat and
verdict specs, and [Make dashboard journeys fit the default timeout under load](https://github.com/terryyin/open-dough/blob/3d0246825ae7a03cc0c0b7b2076c4b1cce7d531c/.planning/seeds/SEED-287-dashboard-journeys-within-default-timeout.md#fit-dashboard-journeys-in-default-timeout) owns the five repeat-admission cases and
`landed-ci-history-no-proof-recovery`.

<a id="hold-landed-ci-follow-up-observations-under-load"></a>

### Hold landed CI follow-up observations under load

**Identity:** SEED-319#hold-landed-ci-follow-up-observations-under-load
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/955-hold-landed-ci-follow-up-observations-under-load/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"09af4aaf9dcf7427169d76686f527b6fdb4038a2dfc814fa9dc152bb83021a35","plan":"253d0a50e1fcd439a3937f51eb9bfc294cfb7e671e3c8c7b6c013c33065ff3ba"}}
```

#### Goal

Maintainers can trust the surviving Done CI history journeys to give the same
verdict on the locally loaded Mac as in hosted CI, with the existing assertions
and observation budgets intact. The journeys verify which landing a Done story
represents and which collected build supplies its timing.

#### Scope

- The relevant SEED-413 renovation is complete. The surviving workflows from
  the original inventory are [Done prior builds](../../e2e/intent/intent-ci-done-prior-build.spec.ts)
  and [Done prior-build provenance](../../e2e/intent/intent-ci-done-prior-provenance.spec.ts).
  Run their three cases on the awake, AC-powered target Mac at two workers
  while one-minute load stays between 30 and 40. Use ordinary parallel work
  when it supplies that load, with bounded CPU contention on the same Mac as
  a fallback. Record the workload and which cases hold or miss their
  observations. Repair reproduced misses at the causal boundary using the
  existing observation that owns it.
- Keep real landing receipt handling and CI collection where the journey
  exercises them. Keep the build-provenance cases on the real published review
  and authenticated history reads. Use MakeMe for domain inputs and keep
  provider answers at their existing boundary. The application still produces
  the result asserted by the test.
- The ledger and scoped backend cases now have typed Vitest proof. The Done
  reference lifecycle and scoped prior average have browser Vitest proof.
  The former receipt boundary case left with automatic follow-up in SEED-330.
  SEED-287 owns the repeat-admission and no-proof-recovery cases. These paths
  fall outside this browser rerun.

Keep the default 30 s case budget, existing 5 s observations, and all
assertions. Those budgets expose slow or incorrect readiness under local
contention. Use independently evaluated runs with Playwright retries set to
zero. The [failure policy](../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
governs every reproduced failure.

#### Key examples

- After a Done landing's selected run is collected and the reader restarts,
  the wall-time history shows the selected landing and the same prior
  reference and chart after a later same-story publication and refresh. The
  refresh uses retained history and causes zero additional Actions calls.
- When an equivalent parent build or a later trunk build supplies the
  timing, opening Done Intent reads history at the represented landing and
  labels the selected build's provenance. The completion revision stays
  distinct from the represented landing.
- Three consecutive runs in the local profile above establish that the cases
  hold their observations. A case already meeting that proof keeps its
  existing synchronization. The hosted verdict covers the same journeys.
