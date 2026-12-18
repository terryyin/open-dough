# Board CI diagnosis

Round 1, starting at 0 cumulative active minutes. [Run 50199974868 attempt 1](https://github.com/terryyin/open-dough/actions/runs/50199974868/attempts/1) at 28da7ae1894c0664356aa9b6ace5264baa1a7321. Logs under git rev-parse --git-path open-dough/evidence. No parked work in tree, coordinator holds slice 2 separately. No diagnostic edits.

- 154818575245 (5), ci1-job.log lines 356–624. Eight failures on enabled Reorder under startup protection. Git pre-receive process tree survived failed test. Empty DIV past window in short sidebar.
- 154818575286 (2), ci1c.json. Preparing, dependencies touch and readiness. Last fails checking notice.
- 154818575638 (6), ci1c.json. Phone Board and touch sidebar. Last fails checking window.
- Hypothesis. Slice 1 puts Reorder outside the disabled startup fieldset and mounts dnd-kit's empty, clipped 1px live status in the body. It can collide with global status selectors and have left = −1px. Check representative journeys once each on HEAD and inspect logs/traces for these signatures, any other failures and hook ownership. Stop at one batch. Local Territory.local macOS on AC, load 3.06, 49% memory free, 16 cores, no competing owned proof. Seven minute limit. Command for sr-before
```
npm run --silent lint -- --authored && npm run --silent test:e2e -- e2e/launches/responsive-session-start.spec.ts e2e/sessions/cursor-sessions-sidebar-layout.spec.ts e2e/stories/backlog-preparing.spec.ts e2e/stories/story-dependencies-touch.spec.ts e2e/stories/story-readiness-accessible.spec.ts e2e/navigation/phone-board.spec.ts
```

sr-before exited 1. Two launch cases enabled Reorder (lines 13,42), four window failures listing DIV (70,101,130,189), one read notice collision naming dnd-kit-announcement (155–157), all match. Two workers, one run. Worker processes cleaned here. Artifacts copied to sr-before-artifacts.

Final ci1f.json inventory complete. 154818574900 (1) adds three of same protected-start failures (ci1-shard1.log). 154818575320 (4) adds ten polite notice collisions, three snapshot button counts (+3/+1/+3) and a changed height (−20.875px) in steady-refresh-carry, ci1-shard4.log 356–775. No other failing jobs.

Hypothesis for sr-observe. Each backlog entry adds one expected button. Reduced card width lets variable-width seven-character revision labels rewrap. Check once, recording line heights across hex extremes on a copy of each rendered note. Add element ID to past-window diagnostic and check touch sidebar once for matching live region. Revert instrumentation in retainedFacts.ts and pageLayout.ts after. Local same machine on AC, load 6.89, 50% free, no competing owned proof, 2 workers.
```
npm run --silent lint -- --authored && npm run --silent test:e2e -- e2e/observation/auto-refresh-recovery.spec.ts e2e/observation/read-failure.spec.ts e2e/observation/steady-refresh-carry.spec.ts e2e/sessions/sessions-sidebar-touch.spec.ts
```

sr-observe exited 1. Counts matched 13/7/13 at lines 9,39,68. Touch sidebar identified dnd-kit-announcement-1 x=-1 width=height=1 (102), matching. Card refresh did not reproduce at local Mac font width in one attempt. Reverted diagnostic edits (sr-instrument.patch). Artifacts retained under sr-observe-artifacts.

sr-geometry hypothesis. The CI delta is precisely one 0.9rem × 1.45 line, the link note containing the variable SHA. Force a width sweep on a copy of the inspected card's note in the actual journey from 220 to 360 CSS px at local font metrics, varying only the SHA text. Stop after one case. Matching line-height change confirms. Instrument retainedFacts.ts then revert. Same AC host, two-worker default, load 9, free 46%.
```
npm run --silent lint -- --authored && npm run --silent test:e2e -- e2e/observation/steady-refresh-carry.spec.ts:97
```
sr-geometry lint caught number + string in diagnostic width. No case started. Correct to a template string, same hypothesis and command for sr-width, stop at one.

Round 1 ended at 3.9 cumulative active minutes. sr-width line 4 (one run) showed width 250, height 41.75 with eeeeeee vs 20.875 with fffffff. This matches CI's one-line delta. sr-width.patch saved, no diagnostic changes remain. AC, load 10.28, free 46%. Slice 1 added handle width taking 24px of card room, exposed existing dependence on proportional font for snapshot labels, added buttons outside startup protection, added separate live status. No environment excluded, no other unrelated defect identified. No base run needed for these direct code changes.

Repair proof. Run once on each affected suite after fixing, keeping two E2E workers and checking resources. Repeat sr-width once with the same diagnostic to require stable note height. Failure during the held push can bypass its release. Check one Codex held-start case before repair for leakage (worker teardown reports processes) as shard 5's process age places its start at 01:19:28 UTC, six seconds before the Codex assertion timed out. Stop after one invocation.
sr-held. npm run --silent lint -- --authored && npm run --silent test:e2e -- e2e/launches/responsive-session-start-codex.spec.ts

sr-held 1/1 enabled Reorder, no local survivor. CI age matches Codex waiting for release when the protected assertion throws. Preserve its existing release order and release in finally on failed assertions before server teardown. In sr-width-fixed, run the same geometry diagnostic once after using monospace for the revision. Load briefly reached 15 after previous run, free 60%, using one case.

sr-width-fixed passed the same diagnostic at each width and the whole case (1/1). Removed temporary changes. sr-ci will run all failed specs and additional consumers of those controls and layout measurements once on the repaired tree, 2 workers, Territory.local on AC, load 11.9, free 46%, no known competing owned proof. Expect no startup leak, no count or notice conflicts, no window or position failures. Seven minute limit.
```
npm run --silent lint -- --authored && npm run --silent test:e2e -- e2e/launches/responsive-session-start.spec.ts e2e/sessions/cursor-sessions-sidebar-layout.spec.ts e2e/launches/agent-launch-publication-receipt-failure.spec.ts e2e/launches/agent-launch-second-server-orphan.spec.ts e2e/launches/agent-launch-second-server.spec.ts e2e/launches/responsive-session-reconciliation-refusals.spec.ts e2e/launches/responsive-session-reconciliation.spec.ts e2e/launches/responsive-session-recovery.spec.ts e2e/launches/responsive-session-start-codex.spec.ts e2e/stories/backlog-preparing.spec.ts e2e/stories/story-dependencies-touch.spec.ts e2e/stories/story-readiness-accessible.spec.ts e2e/observation/auto-refresh-project-isolation.spec.ts e2e/observation/auto-refresh-recovery.spec.ts e2e/observation/auto-refresh-visibility.spec.ts e2e/observation/auto-refresh.spec.ts e2e/observation/project-read-isolation.spec.ts e2e/observation/published-facts-isolation.spec.ts e2e/observation/read-failure.spec.ts e2e/observation/revision-stream-return.spec.ts e2e/observation/steady-refresh-carry.spec.ts e2e/navigation/phone-board.spec.ts e2e/sessions/sessions-sidebar-touch.spec.ts e2e/launches/responsive-session-reconciliation-completed.spec.ts e2e/launches/responsive-session-recovery-restart.spec.ts e2e/navigation/story-reference-catalog-retry.spec.ts e2e/observation/transient-recovery-currentness.spec.ts e2e/stories/story-dependencies.spec.ts
```

sr-ci passed all 64 Playwright cases, lifecycle clean, no remaining failing journey here. sr-front will run typed Dashboard and mounted navigation, stories and launches once after the E2E run, to check retained link text, protection and card layout. AC, free 51%, load 16.77 as E2E finished. No overlapping owned work. Seven minute limit.
```
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/navigation dashboard/frontend-tests/stories dashboard/frontend-tests/launches
```

sr-front passed 365 cases in 109 files and Dashboard types. No open local assertion failures. No temporary instrumentation left. The next check is the coordinator's repaired publication on Linux CI, once for this candidate, expecting all five failed jobs to pass and in particular no surviving Git hook. Local macOS did not independently reproduce the leaked process.

One CI run on the repaired commit will check that startup protection, layout, announcement selection, and whole button counts hold on Linux and that no held push survives.
