# Test Optimization Candidates

## Live candidates

### revision-check-page-time-steps

- **Affected test or fixture:** `dashboard/tests/autoRefreshJourney.ts`
  `passTimeUntilAsked` (via `passTimeUntilChecked`), reached by 10
  `dashboard/frontend-tests` specs (19 cases) and its other consumers across
  `dashboard/tests`, `dashboard/backend-tests` and `e2e`.
- **Observed cost and conditions:** the helper advances the paused page clock
  250 ms at a time and asks the page after each step: about 61 round-trip
  pairs per 15-second check. The 10 frontend specs summed 29.7–44.1 s at
  `--workers=1` (local, 2026-11-16, load 6–12; unchanged runs spread 11 s).
- **Unique protection:** the pace of revision checks (`expectSteadyPace`'s
  bound) and every journey's wait for the page's next periodic check.
- **Alternatives tried:** a 1 s step between the first and last fine 250 ms
  steps (about 20 round trips per check), 2026-11-16: round 1 was
  inconclusive (load rose 8.9 → 13.3); round 2 before 33.2, 44.1, 35.7 s,
  after 29.4, 33.5, 28.8 s, every pair lower but 33.5 above 33.2, so it
  missed the keep rule by 0.3 s and was undone. A planning probe with a
  uniform 1 s step (which loses the pace bound) measured 30.5, 29.8, 29.7 s
  unchanged against 28.6, 27.2, 26.1 s. Untried: each `page.clock.runFor` call also
  appends to Playwright's replayed clock log, which may cost more per step
  than the `askedAfter` evaluation.
- **Decision or evidence needed:** a quieter-machine or CI-sum comparison of
  the coarse step (or of fewer `runFor` calls, e.g. one `runFor` to just
  before the check is due), showing every after-run below every before-run.

### paused-supplier-starting-state

- **Affected test or fixture:** `Distribution/evaluation/cases/guidance-checks/supplier-fixture.sh`,
  the paused-supplier starting project built for each scripted session by the
  `Distribution/evaluation/tests/native-guidance-checks/` checks (through
  `support/native-comparison-pair-fixture.sh` and `case_materialize`).
- **Observed cost and conditions:** native-guidance-checks summed 446 job-s of
  Distribution Tests share 2 on CI run 44213987087 (2026-11-18). Locally each
  scripted session took about 5 s, about 54% of it in `supplier-fixture.sh`
  (75 Git calls), at load 4.7–7.7. Share 2 exhausted its 320 s run deadline on
  slow runners (run 44214090643; main 44201614131); after merging duplicate
  setup across the baseline and launch-command checks (local 266 s to 181 s),
  share 2 passed in 3 min 45 s on the next run.
- **Unique protection:** the native guidance checks' fresh-versus-reused
  baseline acquisition, session counts and each input kind's comparison
  observations, on the recorded paused-supplier case that paid native
  comparisons use.
- **Alternatives tried:** merging duplicate setup and captures (done); a
  bounded pass over `Distribution/evaluation/tests/git-publication` found no
  test-only redundancy above 30 job-s (about 15–18 CI job-s of small
  candidates left: the story-closure observer's second fresh fixture, the
  review and refinement `pushes` variants, admission-wrapper overhead).
- **Decision or evidence needed:** whether to build a lighter paused-supplier
  starting state, which changes the case basis so saved native baselines must
  be recaptured, or to change the share's run budget or shard split; CI share-2
  times on slow runners after the merges show how much margin remains.

### repository-history-build-per-revision

- **Affected test or fixture:** `Distribution/tests/support/repository-history.mjs`
  `buildRepository`, the template every `materializeRepository` history is
  built from (`Distribution/tests/support/repository-fixture.mjs`), used across
  `dashboard/backend-tests/review` and the E2E review and Intent journeys.
- **Observed cost and conditions:** the first case per history in a process
  pays the template build: 1.3–1.9 s for `takenBranchContributionHistory` and
  `trunkModeStory` (local, 2026-11-24, load 6–17). The whole
  `story-review-published-taken.spec.ts` spawned 622 Git processes at load 6:
  33 `add`, 27 `commit`, and 28 each of `pack-objects` and `unpack-objects`
  (a local push per step). Cases building a history inside their 5 s budget
  timed out at load 17–27.
- **Unique protection:** real published Git histories (claims, interleaved
  trunk, merges, unpublished work) behind every Review repository reader proof.
- **Alternatives tried:** maintenance and gc off in a reader clone (small
  saving); reusing an already-built history in one case (saves one build);
  building templates in a `beforeAll` through `prepareRepository`, which moves
  the cost out of case budgets in `story-review-published-taken.spec.ts` (worst
  case 1.1–1.4 s at load 22–28) but leaves the total cost. Batching linear
  fixture pushes on Dec 4 reduced fixture trunk pushes from 20 to 16 across
  22 cases at two workers. Summed case time went from 26.760 s to 24.556 s
  in one comparison and from 23.842 s to 25.915 s in the repeat. No case
  crossed below 100 ms, so the trial was reverted. Reusing the immutable
  trunk history through the interleaving revision across workers reduced
  local elapsed time from 29.66 s to 23.41 s across 31 cases in six Review
  files (two workers, Dec 4). Seven requests shared one preparation. The
  remaining cost is in histories without a prepared prefix and in revisions
  added beyond it. Building those commits with Git plumbing
  (`hash-object`, `mktree`, `commit-tree`, `update-ref`) and writing each ref
  into the bare origin in one step remains untried.
- **Decision or evidence needed:** a measured plumbing rewrite of
  `buildRepository` proven against every history consumer, or a developer
  decision to accept the cost with `prepareRepository` prewarming per spec.

### intent-story-frame-render

- **Affected test or fixture:** `dashboard/frontend-tests/intent/intent-ci-page-mount.ts`
  `mountIntentCiPage`, as `openStoryChanges`
  (`intent-story-changes-fixtures.ts`) and the other Intent story fixtures
  mount it; `intent-story-intent-only.spec.ts` is the measured case.
- **Observed cost and conditions:** after selecting directly, activating
  controls in-page and polling every 5 ms (2026-11-27, local, load 20–29),
  the six `intent-story-intent-only.spec.ts` cases took 173–272 ms each in a
  full group run, down from 629–2084 ms (load 8). A mount took 11–160 ms,
  opening Intent on the selected story 30–190 ms, choosing Whole project
  30–230 ms, and reselecting the story 60–90 ms. That time is the configured
  frame's own React rendering, not waits. The target is 100 ms a case.
- **Unique protection:** the Intent filters and the story's choices as the
  configured page composes them: the Recent stories scope, the page-kept
  reading place across Development and Whole project, and selection.
- **Alternatives tried:** removing the Board detour on selection, in-page
  activation and the 5 ms poll interval (kept). The summary-comparison
  family (2026-11-27) now mounts `mountCiScope` unless the case needs page
  story selection, the Files drawer, or a review diff, and activates sort
  and Show % in-page; most of those cases then ran under 100 ms locally at
  `--workers=1`. That does not measure `intent-story-intent-only.spec.ts`.
  Untried: mounting the story-only cases (no Whole project or perspective
  switch) on `intent-story-perspective.tsx`'s `mountStoryIntent`, which
  renders `IntentPerspective` without the frame; and profiling the story
  view's first render with a trace to find avoidable render work.
- **Decision or evidence needed:** a focused comparison of the story-only
  cases on `mountStoryIntent` against the frame mount at comparable load, and
  a render profile showing whether the remaining cost is in test-only
  composition or in the product's first render.

### frontend-development-react-render

- **Affected test or fixture:** `dashboard/frontend.vitest.config.mts`, which
  renders every mounted Dashboard Frontend case with React's development build.
- **Observed cost and conditions:** In CPU profiles of the Intent cases
  (local, 2026-11-27, load 10–19), React's development JSX runtime (`jsxDEV`,
  which records a debug stack per element) took 20–77 ms per case and was the
  largest JavaScript cost after in-page activation replaced trusted clicks.
  With `NODE_ENV=production`, ten sampled cases fell by roughly 30–45%, for
  example 350 → 189 ms and 319 → 180 ms.
- **Unique protection:** `dashboard/frontend-tests/intent/intent-ci-comparison-strict-mode.spec.ts`
  proves that comparison and proof reads reattach after StrictMode's
  development-only effect cleanup. The production build drops StrictMode's
  double effects, so that case failed. Other development-only React checks
  would also stop running.
- **Alternatives tried:** `NODE_ENV=production` for the whole frontend group
  (2026-11-27): 933 of 937 cases passed. The StrictMode case failed for this
  reason, and two others failed for causes fixed separately. The change was
  undone.
- **Decision or evidence needed:** whether StrictMode effect-cleanup proof can
  move to its own development-build run (a separate Vitest instance or
  project), letting the rest of the group render production React.

### managed-delivery-transport-stall-bound

- **Affected test or fixture:** `Distribution/tests/skills/dough-execute-plan/execution-increment-managed-delivery-transport-test-fixtures.mjs`
  `boundMs = 2_000`, waited by each stall case in
  `execution-increment-managed-delivery-transport.test.mjs`,
  `-transport-push.test.mjs` and `-resume-transport.test.mjs`.
- **Observed cost and conditions:** the three files summed a mean of 26.3 s
  of `files[].durationMs` on CI run 47434166287 (revision `b89cd905e`,
  attempts 1, 3 and 4, 2026-12-04). Each stall case waits the full bound
  after real repository setup.
- **Unique protection:** a stalled fetch, a push stalled before acceptance,
  a push accepted with its answer lost, a stalled post-push confirmation and
  a fetch stalled after a rejected push each stop with the candidate
  preserved and retry once, under both deliver and resume.
- **Alternatives tried:** removing overlapping cases (SEED-464 slice 5)
  merged the CLI stalled-fetch case into the stalled-fetch case; each
  remaining case reaches a distinct stage. A shorter bound was ruled out
  untried because it tightens the `boundMs + deliveryAllowanceMs` window
  under CI load.
- **Decision or evidence needed:** CI-load flake evidence for a shorter
  test bound (for example repeated runs at 1 s), or a design that proves the
  per-stage stop without a real wait.

### managed-delivery-per-host-ownership-journeys

- **Affected test or fixture:** the `for (const host of Object.keys(hosts))`
  loops over Claude and Cursor in
  `Distribution/tests/skills/dough-execute-plan/execution-increment-managed-delivery-owner.test.mjs`,
  `-owner-gaps.test.mjs` and `-resume-owner.test.mjs`.
- **Observed cost and conditions:** the three files summed a mean of 19.8 s
  on CI run 47434166287 (revision `b89cd905e`, attempts 1, 3 and 4,
  2026-12-04); each host repeats the same real repository journey.
- **Unique protection:** the real installed `deliver` and resume ownership
  journeys through each hook-bridge route (Claude session identity, Cursor
  generation identity).
- **Alternatives tried:** SEED-464 slices 2–4 moved classification, gap
  mapping and session selection to direct Node tests and kept one journey
  per host route. Running one host per journey was ruled out to keep both
  routes proven end to end.
- **Decision or evidence needed:** direct proof that the Claude and Cursor
  hook routes differ only in owner derivation (already covered by
  `ci-host-bridge.test.mjs`), which would let one real journey serve both.

### distribution-remaining-journey-variants

- **Affected test or fixture:** installed-command journeys that still prove
  one rule's variants: `Distribution/tests/skills/dough-execute-plan/workspace-publication-admission*`,
  `workspace-publication-admitted-completion.test.mjs`,
  `workspace-publication-owned-*`, `workspace-publication-startup-agent-race.test.mjs`
  and `-agent-resume.test.mjs`; `dough-story-refinement/preparation-assignment-continuation.test.mjs`
  case 1 (five `continue` runs); `dough-story-wrap-up/trunk-closure-owner-ended-record.test.mjs`;
  `Distribution/tests/support/supplier-dependency-*.test.mjs` and
  `supplier-reconciliation*.test.mjs`; `ci-mailbox-await-exception-cases.mjs`.
- **Observed cost and conditions:** local, 2026-12-05, four job slots, load
  4–16. After plan 982 moved rule variants of six families to their module
  contracts, these files still run one full journey per variant at 1–8 s a
  case.
- **Unique protection:** admission reconciliation and completion, owned-draft
  and agent-race routes; continuation's agent and allocation mismatch;
  closure recovery only while the worktree exists; supplier dependency
  resolution; `awaitRevision` exception handling.
- **Alternatives tried:** none in these files. The same approach cut its
  families' summed case time by about a third or more: direct cases on the
  deciding export (`readAdmissionSource`, reconcile and `commitWorkspaceClaim`,
  an exported continuation mismatch predicate, `completeFinalClosure`, a
  `resolve-dependency` module seam, in-process `awaitRevision`), keeping one
  journey per route.
- **Decision or evidence needed:** a pass that reshapes those seams and
  measures each family before and after.
