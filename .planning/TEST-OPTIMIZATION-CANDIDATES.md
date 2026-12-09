# Test Optimization Candidates

## Live candidates

### e2e-page-request-waits

- **Affected test or fixture:** `dashboard/test-support/pageRequestNotes.ts`
  `untilNotedAnswered` (through `untilPageRequestsAnswered`, `openUntilRead`
  and `reloadUntilRead`), used by nearly every E2E journey.
- **Observed cost and conditions:** 361 s of step self-time over 8,184
  calls in the 802 E2E cases of CI run 48241987106 (`7e6b45ace`,
  2026-12-09, six shards, every core a worker): the largest cost after
  dashboard start. Each wait loops two `page.evaluate` round trips until the
  page's noted requests are answered.
- **Unique protection:** every journey's assertion reads the page only after
  the server has answered what the page asked, so no case passes or fails
  on a half-read page.
- **Alternatives tried:** none executed. Plan 996 (2026-12-09) read the
  helper and judged most of the time to be the real server's latency, not
  the loop; that split was not measured.
- **Decision or evidence needed:** a trace-based split of one slow journey's
  waits into server answer time and helper round trips; if the round trips
  are material, an in-page promise the helper awaits once.

### e2e-cold-bundle-first-navigation

- **Affected test or fixture:** the first navigation of each E2E case
  (`openUntilRead` in `dashboard/test-support/pageRequestNotes.ts`) against
  the run-shared preview build.
- **Observed cost and conditions:** 184 s over 331 first navigations in CI
  run 48241987106 (`7e6b45ace`, 2026-12-09), about 0.56 s each: every case
  opens a fresh browser context and loads the 1.5 MB app bundle uncached.
- **Unique protection:** each case's isolation from another case's browser
  storage and cache, and the journeys' use of the built preview that
  production serves.
- **Alternatives tried:** none executed. `NODE_COMPILE_CACHE` for the
  server's start was measured and changes nothing (434 against 458 ms over
  twelve alternated boots), which is a different cost.
- **Decision or evidence needed:** whether a worker-shared HTTP cache for
  the immutable bundle (or a context reused per worker with storage
  cleared) keeps the isolation the journeys rely on, with the first
  navigation's step time compared inside one run.

### launch-command-evaluation-second-backend-run

- **Affected test or fixture:** `e2e/distribution/launch-command-evaluation.spec.ts`
  (two ordinary cases) through the shared observer `case_observe_proof` in
  `Distribution/evaluation/cases/guidance-checks/launch-command-tests/case.bash`.
- **Observed cost and conditions:** 72.7 s and 78.4 s on CI run 48241987106;
  locally one turn is 28.8 s (2026-12-09, load 8–11): the historical
  backend suite 11.2 s, the historical E2E suite 11.7 s, clone and install
  5 s.
- **Unique protection:** the launch-command guidance check's verdict on a
  real pinned workspace, with both historical suites observed per turn.
- **Alternatives tried:** plan 996 slice 3 probed preparing the pinned
  workspace once: clone and install are 17% of a case and an APFS clone of
  the prepared workspace costs what it would replace, so nothing changed.
  Turn 2's protective diff touches no file the 28-test backend suite reads,
  so that run repeats turn 1's.
- **Decision or evidence needed:** whether the observer may skip a suite
  whose inputs a turn's diff does not touch, which changes the contract the
  native evaluation runner shares and the spec's `backend-turn-2.json`
  assertion.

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
  Plan 995 (2026-12-09) made the fixture's Git calls cheaper in local runs
  by starting the developer-tool Git without Apple's launcher
  (`native-guidance-check-paused-supplier.sh` 18.2, 14.8, 14.3 s to 14.9,
  12.4, 12.4 s); CI's Linux has no launcher, so the CI cost is unchanged.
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
  into the bare origin in one step remains untried. Plan 995 (2026-12-09)
  gave runs through `scripts/test.sh` one template store
  (`repository-template-store.mjs`), so a described history is built once
  per run instead of once per test process: build commits fell from 444 to
  206 over 88 Distribution files and their file time by 1.5–4%, about 7 s
  of the `distribution-node` group on CI. Vitest and Playwright runs name no
  store and still build per process; the per-revision cost is unchanged.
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

### claim-agent-push-race-journeys

- **Affected test or fixture:** `Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-agent-race.test.mjs`
  (three real push-hold or reference-transaction races).
- **Observed cost and conditions:** local, 2026-12-05, load 3–8: the race file
  5.5 s for three cases, left after plan 982 moved the other journey variants
  of its family to module contracts.
- **Unique protection:** the claim agent's rename-or-keep decision when a
  rival wins a push race (`reselectClaimAgent`).
- **Alternatives tried:** none in this file. The rename-or-keep decision
  needs workspace and `onto` state, so a direct case needs a seam taking those
  as inputs.
- **Decision or evidence needed:** a focused before/after of that change.

### native-admission-candidate-identity

- **Affected test or fixture:** `Distribution/evaluation/tests/native-harness/native-admission-reuse.test.mjs`
  and `support/native-admission-reuse-gap-cases.mjs`, through the fixture's
  `compare` into `compareAdmission`
  (`Distribution/evaluation/src/native-admission-reuse*.mjs`).
- **Observed cost and conditions:** 20.4 s on slow-runner CI run 47827680971
  (`e89f498e3`); locally about 0.5 s per comparison and 1.1 s per case of
  source-layer copy (2026-12-09, load 4–10).
- **Unique protection:** each admission-reuse gap verdict against a real
  candidate identity and installed payload.
- **Alternatives tried:** plan 994 slice 4 ran the comparisons in process; it
  saved only node startup (about 0.1 s per call) and failed its timing gate
  (before 18.6 / 17.1 / 16.9 s, after 17.2 / 16.9 / 16.5 s). Narrowing the
  copied layer was ruled out: `candidateIdentity` hashes an import closure
  traced at runtime from `execution-start.mjs`, not a small static subset.
- **Decision or evidence needed:** a production seam that computes the
  candidate identity once per fixture (or accepts a precomputed identity),
  with a before/after of the file.

### trunk-closure-finish-journeys

- **Affected test or fixture:** the installed `finish` journeys under
  `Distribution/tests/skills/dough-story-wrap-up/` (trunk closure, story
  closure, `trunk-closure-inherited-completion.test.mjs`).
- **Observed cost and conditions:** the trunk-closure family summed 132.4 s
  over 103 cases on slow-runner CI run 47827680971 (`e89f498e3`); plan 994
  estimated about 60 s removable.
- **Unique protection:** finish publication, held failures and replacement
  observers through the installed CLI and a real observer process.
- **Alternatives tried:** plan 994 slice 2 moved four inherited-completion
  variants to observer and completion-gate cases. "A stale parent success
  replaced by a running attempt" stayed: no other case fails when the listed
  run overrides the current attempt. Plan 995 slice 5 (2026-12-09) removed
  the "without integrated-state completion" twin in
  `trunk-closure-inherited-completion.test.mjs` (7.1 s locally): `finish`
  never reads the policy, and "an earlier planning-only commit pushed with
  the closure completes on the green pushed basis behind both" fails when
  inherited evidence is honored only under a declared policy.
- **Decision or evidence needed:** a testability redesign of `finish` (an
  in-process typed handler with real Git but no installed CLI or observer
  process), and a module-level case for current-attempt precedence.

### format-changed-files-file-selection

- **Affected test or fixture:** `Distribution/tests/support/format-changed-files.test.mjs`
  and the pre-commit hook tests, which run real `npm`, ESLint, Prettier and
  `tsc` through `scripts/lint.mjs`.
- **Observed cost and conditions:** 39.2 s over 23 cases on slow-runner CI
  run 47827680971 (`e89f498e3`).
- **Unique protection:** the real formatter and lint tool runs on the files a
  commit changes.
- **Alternatives tried:** none; plan 994 excluded them because their time is
  the tool runs they prove. A file-selection seam in `scripts/lint.mjs` would
  save about 4 s.
- **Decision or evidence needed:** a seam that proves file selection without
  the tool run, with a before/after of the family.

### installed-cli-child-processes

- **Affected test or fixture:** every journey under
  `Distribution/tests/skills/dough-execute-plan/`,
  `Distribution/tests/skills/dough-story-wrap-up/` and
  `Distribution/tests/skills/dough-land/` that runs an installed command
  (`execution-increment-delivery.mjs`, `ci-mailbox.mjs`, `finish`) as a real
  `node` process, through `createManagedFixture` and its sibling fixtures.
- **Observed cost and conditions:** the `distribution-node` group summed
  785.0 s over 592 files on CI run 48231077554 (`f5753b37f`, 2026-12-09, four
  jobs), 363 s of it in `dough-execute-plan` (run 48200231077). Locally a
  test process has a child alive for 87% of its wall time; 88 Git-heavy files
  started 15,553 Git processes (about 177 a file) after plan 995, spread over
  the publication flow (`maintain-default-checkout.mjs` about 2,100,
  `publication-git-process.mjs` 1,922, `gitCommonDir` 818).
- **Unique protection:** the installed commands' argument handling, exit
  codes and receipts, and the publication and CI-observer journeys through
  real Git and a real observer process.
- **Alternatives tried:** plan 995 (2026-12-09): starting the developer-tool
  Git without Apple's launcher (kept; whole suite 690.7 s to 591.7 s locally,
  no CI effect); one template store per run for described repositories (kept;
  build commits 444 to 206 over 88 files, 1.5–4% of their file time, about
  7 s on CI); one checkout-identity read per mailbox listing and hook call
  (undone: 670 fewer of 3,163 identity reads, under its line of 1,000; the
  rest need a spawn-free read of `.git` and `commondir`); `NODE_COMPILE_CACHE`
  (175 ms cached against 171 ms per CLI start); `node --test
  --test-isolation=none` (no per-file gain).
- **Decision or evidence needed:** a developer decision on typed in-process
  entry points for the installed commands, which moves where the process
  boundary is proved, with one family converted and its CI file sum compared.

### managed-delivery-journey-redundancy

- **Affected test or fixture:**
  `Distribution/tests/skills/dough-execute-plan/execution-increment-managed-delivery-resume-lifecycle.test.mjs`
  ("unread failures survive resume and a later failure is delivered";
  "undiscovered revision through completion reports truthful unproved
  coverage"),
  `execution-increment-managed-delivery-resume-owner.test.mjs` (the
  unidentified half of "a claude resume without its coordinator's identity,
  or with another coordinator's"),
  `execution-increment-managed-delivery-reconciliation.test.mjs::validated reconciled candidate pushes and attaches the exact accepted SHA`
  and
  `execution-increment-managed-delivery-reconciliation-stops.test.mjs::sibling backlog change preserves backlog semantics through the rebase adapter`.
- **Observed cost and conditions:** 14.7 s of local case time together
  (per-case profile, 2026-12-09, four jobs, load 5–11), about 2.6 s a case;
  the family is 41 cases after plan 995 removed twelve.
- **Unique protection:** not established. A read of the tests and production
  branches names a cheaper survivor for each; the two reconciliation cases
  kept their place because no survivor failed.
- **Alternatives tried:** plan 995 slice 5 (2026-12-09): with the rebase
  adapter bypassed in `owned-suffix-reconciliation.mjs`, the sibling-backlog
  case and its named survivor in `publication-racing-suffix.test.mjs` both
  stayed green and only `execution-increment-publication-done-records` failed;
  with `--validated-candidate` ignored, every case stayed green, the
  validated-candidate case included. The three resume cases were not reached.
- **Decision or evidence needed:** for the two reconciliation cases, a fault
  that makes the case itself fail, which shows what it protects; for the
  three resume cases, the survivor-under-fault check plan 995 applied to
  their siblings.

### evaluation-shell-shared-setup

- **Affected test or fixture:**
  `Distribution/evaluation/tests/delivery-evidence/delivery-evidence-return-transport.sh`
  (payload install per family-entry run, in
  `delivery_evidence_install_payload`) and the counterexample set shared by
  `Distribution/evaluation/tests/git-publication/support/git-publication-native-substitute-one-shot-counterexamples.sh`.
- **Observed cost and conditions:** the transport check took 28.5 s locally
  after plan 995 (2026-12-09, load 6), 7.5–9 s of it in the payload install
  each of its 20 family-entry runs performs; the shared counterexample set
  costs about 13 s of 148 s across the one-shot checks.
- **Unique protection:** each scenario's verdict from a fresh installed
  payload, and each one-shot journey's rejection of the shared
  counterexamples.
- **Alternatives tried:** none executed. Sharing one install across the 20
  separate processes needs a cross-process cache in the evaluation tool; seven
  of the one-shot journeys carry counterexample sets of their own, so the
  shared set is under 15% of their time.
- **Decision or evidence needed:** whether a payload cache keyed by the
  payload's identity is acceptable in the evaluation tool, with the transport
  check timed before and after; merging the two `node` observers of a
  counterexample replay is untried.
