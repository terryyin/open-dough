# Deferred view diagnosis

[Failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Round 1. [CI attempt 1](https://github.com/terryyin/open-dough/actions/runs/50565268200/attempts/1)
at b6d19c3c3adbbc29d0b7d42f6c8d404fa46a8af8, Ubuntu Chromium. One
failure in one observed run per case. Load, workers and competing work
on the runners unknown. Job and failure output artifact IDs follow.
Logs and intent.zip are in the checkout's Git open-dough/evidence.

- Shard 2, 156024717224, 17340518654, ci1-shard2.log. No Terminal
  websocket for agent-launch-session-state-pace:117.
- Shard 3, 156024717381, 17340992389, ci1-e2e.log. Loading Intent…
  instead of review content in intent-candidates-read-recovery:35,
  intent-ci-comparison-taken:38, intent-ci-wall-time-history-pending:102,
  intent-file-purpose-proof:152, intent-project-scope-timing-refresh:70,148,
  intent-read-boundary-recovery:57 (listing and settings),134.
- Shard 4, 156024717399, 17340624937, ci1-shard4.log. No Terminal
  websocket for agent-launch-ad-hoc-terminal:167,198.

Compared with c945384fc, the story introduced lazy components behind
Suspense in OnDemandViews, PageFrame and boardOrIntent on these paths.
No base run claimed. Slice 2 is stashed. The separate session confirmation
test repair and diagnosis are present. No temporary diagnostic edits.

## Reproduction

A paused page clock may prevent React committing a resolved view after
showing the Suspense fallback. Run once with one frozen-clock example
per destination, unchanged, to look for both signatures. Stop after
this pair. Use existing production Chromium journeys to observe actual
review content and Terminal attachment. No instrument.

`npm run --silent lint -- --authored && npm run --silent test:e2e -- intent-candidates-read-recovery.spec.ts agent-launch-session-state-pace.spec.ts:117`

Territory.local awake on AC, load 2.88 on 16 CPUs, memory 73% free,
Spotlight and deployed preview active, no competing proof seen.
Use runner defaults, caffeinate -s -i, sequential runs. Allow five
minutes for lint and this pair. Reassess on contention or load changes.

Round 1 ended after 1.5 cumulative active minutes. views1.log lines 3–12,
44–56, views1.log.run.json exit 1 and views1-artifacts contain both
matches, 1/1 per view on macOS Chromium (two configured workers).
Both status messages persisted in error-context.md even though both
scripts returned HTTP 200 in trace.zip. The Terminal websocket never
opened. This rules out Linux-only and unavailable scripts for that pair.
React DOM's react-dom-client.production.js:12185 schedules a timeout
for a retry within 300 ms of showing a fallback. A paused page clock
holds that commit. No unrelated defects found.

## Repair

Cache the selected component per script and publish the import outcome
to mounted subscribers. This should let both views open while time stays
paused and keep stale deployment recovery and on-demand loading intact.
Run the two unchanged journeys alongside all implicated cases and
the resource, bookmark and navigation cases once. Then check one build
for separate assets. Stop and reassess on failure. Same host awake on AC,
load 2.64 and 73% memory free, no competing proof seen. Retain two
configured workers, sequential checks under caffeinate. Allow ten minutes
for focused journeys and five minutes for the build.

`npm run --silent lint -- --authored && npm run --silent test:e2e -- intent-candidates-read-recovery.spec.ts intent-ci-comparison-taken.spec.ts intent-ci-wall-time-history-pending.spec.ts intent-file-purpose-proof.spec.ts intent-project-scope-timing-refresh.spec.ts intent-read-boundary-recovery.spec.ts agent-launch-session-state-pace.spec.ts agent-launch-ad-hoc-terminal.spec.ts board-opening-resources.spec.ts story-card-review-intent.spec.ts intent-ci-follow-up-return.spec.ts`

`npm run --silent lint -- --authored && npm run build:dashboard`

views2.log, views2.log.run.json exit 0, 22 Chromium journeys passed.
Neither failure recurred (0/9 Intent, 0/3 Terminal). Authored lint
identified an auto-fixable void return in the import rejection handler.
Drop the unused return explicitly for the build check. No behavior
depends on it. Same host on AC, load 5.36 on 16 CPUs after the E2E run.

views3.log and views3.log.run.json, exit 0. Authored lint, type check
and production build passed. Entry scripts total 343.24 kB gzip. Vite
warns about the 667.93 kB minified index chunk. Terminal, Intent and
the retained follow-up remain separate. Next experiment is one hosted
workflow on publication. With script completion independent of elapsed
page time, all twelve journeys should pass under shard load. Stop and
reassess on any repeat. The coordinator owns that check.
