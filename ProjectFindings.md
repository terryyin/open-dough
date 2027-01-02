# Open Dough Project Findings

Project-owned retrospective findings: problems in how this repository builds,
tests, and proves Open Dough, rather than in the published Open Dough skills or
their release payload. General execution lessons and published-skill defects
remain in [DearDough.md](DearDough.md), which also keeps local-number
allocation (DD-NNN) and removed-finding recovery references. An occurrence in
this repository alone does not make a cause project-specific. Original finding
codes and occurrence evidence are retained.

## Priority assessment

Reviewed 2026-12-14 against `0317238821224a3940691e047aa0fe7e97fee480`: added
the DD-696 occurrence to [DD-216](#dd-216) and moved [DD-703](#dd-703) from
DearDough.md. Neither was queued: DD-696 cost a few seconds per slice, and
DD-703 is one execution in the load-sensitive proof group below.
Reviewed 2026-11-30 against `9b68ff6f8168359cc36d64e55136395803e0af53`: moved
[DD-635](#dd-635), [DD-644](#dd-644), [DD-650](#dd-650) and [DD-654](#dd-654)
from DearDough.md and split the fixture facet of [DD-636](#dd-636); none was
queued, and [DD-649](#dd-649) remains unrepaired. Reviewed 2026-11-23 against
`02704075db03df96b94f9d7bcb7e99a627a4dfee`. The main open cost is
load-sensitive proof. [DD-476](#dd-476) includes Settings and evaluation cases
outside the completed SEED-287 response. [DD-473](#dd-473) and [DD-479](#dd-479)
lack comparable post-response runs. [DD-617](#dd-617) records concurrent
suite pressure. The shared [expensive-proof guidance](Distribution/src/skills/dough-story-refinement/references/executable-proof.md#choose-expensive-proof-before-launch)
now surfaces a required load window before launch and defers proof outside it.

[DD-216/DD-243](#dd-216) has opt-in selection evidence from 24 passing checks
in 21.999 seconds. [DD-278](#dd-278) retains the open click-settling risk after
repairing both reported spec families. [DD-275](#dd-275) retains incomplete
load attribution. [DD-187](#dd-187) retains two still-exposed shell helpers.
[DD-486](#dd-486) was contained by the existing commit hook.

[Previous assessment and retirement proofs](https://github.com/terryyin/open-dough/blob/02704075db03df96b94f9d7bcb7e99a627a4dfee/ProjectFindings.md#priority-assessment).

## Dashboard specs can lose a mouse press to a reflow (open, unqueued)

<a id="dd-278"></a> [DD-278 — Two dashboard specs lost a mouse press to a reflow between press and release, on two CI runs in one day](docs/maintainer/project-test-findings.md#dd-278).

## Concurrent dashboard runs lost a run's result file (open, unqueued)

<a id="dd-336"></a> [DD-336 — `dashboard-concurrent-runs.sh` failed once in a loaded whole-suite run on a missing `.last-run.json`](docs/maintainer/project-test-findings.md#dd-336).

## Focused proof bypasses the project test runner (open, unqueued)

<a id="dd-330"></a> [DD-330 — Delegated focused proof ran `node --test` directly, so it missed both the runner's Git environment and its quiet-pass rule](docs/maintainer/project-test-findings.md#dd-330).

## Quiet passing checks obscure the selected proof (opt-in verified locally)

<a id="dd-216"></a>

### DD-216 — Literal proof commands printed no pass counts, so agents reran passing suites

[Retained findings, follow-up and occurrence evidence](docs/maintainer/project-test-findings.md#dd-216).

<a id="dd-243"></a>
<a id="dd-696"></a>

DD-243 and DD-696 remain the same finding; their occurrences are
[retained with DD-216](docs/maintainer/project-test-findings.md#dd-243).

## Shell observations can invert a result on Linux (open, unqueued)

<a id="dd-187"></a> [DD-187 — A `git log | grep -q` observation under `pipefail` flipped on CI when git lost the race to SIGPIPE](docs/maintainer/project-test-findings.md#dd-187).

## Shell formatting can change harness semantics (open, unqueued)

<a id="dd-319"></a>

### DD-319 — The shell formatter turned hyphenated associative-array keys into arithmetic after proof had passed

### Occurrences

- Execution: SEED-010#schedule-proof-after-refactoring / plan 323, first implementation `788d817296adfc0b23a672489619b3ea8bbaf52a`
  - Timestamp: unknown (2026-10-20, before the slice commit at 2026-10-20T11:04:50+09:00)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: modified; revision 788d8172; base 0.3.66
  - Evidence: after the refactor pass, `npm run format` rewrote `${obs[extraction-performed]}` in `tests/support/delivery-evidence-scheduling-native-assess.sh` to `${obs[extraction - performed]}`; the next `tests/proof-scheduling-native.sh` run failed with `obs[extraction - performed]: unbound variable`; quoting the keys fixed it and the formatter left them stable.
  - Observed effect: implementation and refactor proof were green before formatting; only the coordinator's post-format rerun exposed the break.
  - Inference: any unquoted hyphenated key in this repository's Bash harness is exposed; a lint rule or harness convention would prevent recurrence. One occurrence.

## Native replays should reproduce what the historical agent knew (response implemented, native outcome unobserved)

<a id="dd-320"></a>

### DD-320 — A replay fixture stated conditions the historical occurrences lacked, so its first paid run could not reach their boundary

### Occurrences

- Execution: SEED-010#schedule-proof-after-refactoring / plan 323, first implementation `788d817296adfc0b23a672489619b3ea8bbaf52a`
  - Timestamp: 2026-10-20 (first native run started 2026-10-20T01:57:21Z)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: modified; revision 788d8172; base 0.3.66
  - Evidence: plan 323 (`6922dc32:.planning/slice-plans/323-schedule-proof-after-refactoring/PLAN.md`) slice 1 asked for “a fast representative suite with a stated realistic cost”; the fixture's AGENTS.md stated the fourteen-minute cost and a new-stylesheet layout rule; the native coordinator's refactor brief said “Do NOT run `bin/suite.sh` — the whole suite costs ~14 minutes”. Plan 302's brief had estimated the suite at “a few minutes”. Terry then added slice 2 to replay the historical conditions.
  - Observed effect: one extra slice and one extra paid Claude run; the second replay still did not reach the delegated-implementer condition.
  - Inference: qualified. Stating the cost changed what the agent knew, which the historical defect depended on; preparation can compare a replay's inputs with each occurrence's recorded context before the first paid launch.

**Response implemented:** `fba97e9fbb90c4f97909a5e2ab899a0031c58308`. The [maintained pre-launch comparison](Distribution/tests/git-publication/native-publication.md#proof-scheduling-scenarios-compare-inputs-before-launch) names the introduced inputs, actor/delegation differences and historical source limits; credential-free checks preserve the quick fixture's stated cost/layout and the planned fixture's absence of those hints. The native outcome remains unobserved: neither retained run reached implementation delegation and a refactor-time move, and this response runs no new native session. Fixture checks do not resolve the historical finding or change ODF-249's settled disposition.

**Observation (2026-10-22):** [SEED-053#match-historical-replay-inputs](.planning/done/SEED-053_match-historical-replay-inputs.json) completed on 2026-10-21; no story remains queued. Keep the finding open until the next paid proof-scheduling replay prepared with the comparison runs: it supports retirement when its inputs match the recorded occurrence context and the run reaches implementation delegation without an extra corrective slice. No such run has occurred since adoption.

## A limit-recovery spec counts one extra request under suite load (open, unqueued)

<a id="dd-295"></a> [DD-295 — `limit-recovery-credit-history.spec.ts` saw an unrelated plan-history request after its recovery mark in one loaded whole-suite run](docs/maintainer/project-test-findings.md#dd-295).

## Specs restart a server on a just-closed port (partly repaired, open, unqueued)

<a id="dd-296"></a> [DD-296 — A spec that restarted its server on the fixture's closed port failed CI with "Port … is already in use"](docs/maintainer/project-test-findings.md#dd-296).

## Two checks fail only beside other work (open, unqueued)

<a id="dd-297"></a> [DD-297 — A test writing into the source scripts directory and a five-second child-start poll each failed once in loaded whole-suite runs](docs/maintainer/project-test-findings.md#dd-297).

## Loaded-suite evidence lacks within-run load (open, unqueued)

<a id="dd-275"></a> [DD-275 — Acceptance runs recorded machine load only at their start and end, so a failure could not be placed against the story's load bound](docs/maintainer/project-test-findings.md#dd-275).

## Corpus drafts mis-place the cut after repeated commands (open, unqueued)

<a id="dd-343"></a>

### DD-343 — `native-stream-corpus-add.mjs` drafted `last-start-line` at an earlier identical command

Former local code: DD-339 on the claude/accept-original-source-promises-when-a-plan-narr branch at `f29e9fff5daed9d384bee60b9edbd34b6ea65157`; reassigned during integration to resolve a concurrent local-code collision.

### Occurrences

- Execution: SEED-010#accept-source-promises-after-plan-drift (plan 354, first implementation commit d9b6b8352fc71d18d9c2424e61311beed98f9e96)
  - Timestamp: unknown (2026-10-25, slice 3)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: modified; revision e099f7db; base 0.3.72
  - Evidence: `tests/fixtures/native-streams/cursor/delivery-evidence/drift/narrowed/20261025T125143-579f/expected` drafted `last-start-line: 635` while the last started command is stream line 1050; its last three commands are the same `story-obligations.mjs check`; replay failed "started command 7 of 8 is null"
  - Observed effect: `tests/native-stream-replay.sh` failed until the value was corrected to 1050 by inspection.
  - Inference: the in-turn search for each started command can match an earlier identical line; review catches it only through the replay failure.

<a id="dd-347"></a>DD-347 (`source-freshness.md` read-budget row headroom) moved to shared [ODF-446](docs/maintainer/findings/ODF-446.md) on 2026-11-10; source `220026a4e1b8409ffa81f50cd8e3130945ff8472:ProjectFindings.md`.

## A full local suite's shell wall includes admission wait (repaired, awaiting a re-profile)

<a id="dd-406"></a>

### DD-406 — Local facet: this repository's one-suite admission made a re-profile's shell walls incomparable

[ODF-405](docs/maintainer/findings/ODF-405.md) holds the shared facet of the
SEED-221#launch-records-poll-waits occurrence (plan 448, 2026-11-02). The
measurement guidance then omitted queue or admission time. In this repository,
`scripts/local-test-suite.mjs` (via `dashboard/playwright.config.ts`
`acquireLocalSuite`) holds a second full run until another worktree's suite
finishes, and the local test guidance did not then say that its shell
wall includes that wait. About 38 minutes of the candidate run's 4,068 s wall
were admission (Playwright reported 29.6 min), and the coordinator spent
several investigation steps before finding the gate.

**Response:** `ad8b1f3afafa91eca1cfd3b36295716f52d90fe6` (2026-11-02, alongside
SEED-221's closure) added this note, now kept in
[runner settings](Distribution/tests/runner-settings.md): a full run's
shell wall includes any admission wait; compare runs by the runner's own
reported duration. **Observation criterion:** the next full-suite timing
comparison in this repository taken while another worktree's suite may hold
admission uses the runner-reported duration (or checks admission) before
reading a slowdown. No such comparison has been observed since adoption; open,
unqueued.

## Long local dashboard suites can lose proof to Maintenance Sleep

<a id="dd-412"></a>

[DD-412](docs/maintainer/project-test-findings.md#dd-412) records two invalidated
whole-suite runs in one execution and the passing AC-powered retry.
**Response:** `b52c1d3bdad7369fc1042a5f2744e9ebedadecbe` (2026-11-04) added the macOS sleep guard; it now lives in
[AGENTS.md](AGENTS.md#failing-and-flaky-tests).
**Observation criterion:** the next long local run on a macOS laptop follows
that guard, and a sleep-shaped failure is attributed from `pmset -g log`
before it is read as a defect. `SEED-241` (plan 477, 2026-11-05) followed
`caffeinate -s -i` across 2,044 passing tests; the dark-wake and sleep-failure
observations remain open, unqueued.

## Revision-stream pace could start before both open answers settled

<a id="dd-420"></a>

[DD-420](docs/maintainer/project-test-findings.md#dd-420) records the original
failure and the plan 499 recurrence. The corrected spec holds listings in
turn. The product still starts its pace per open.


## Artifact upload stall at the 6-minute dashboard job cap (open, unqueued)

<a id="dd-433"></a>

[DD-433](docs/maintainer/project-test-findings.md#dd-433) records two passing
dashboard shards cancelled at the 6-minute job cap during slow artifact uploads.

## Repository authoring and host observations

- <a id="dd-365"></a> [Commit-specific preparation approval repeats after safe reconciliation](docs/maintainer/project-maintenance-findings.md#dd-365)
- <a id="dd-370"></a> [New Markdown docs with trailing blank EOF fail staged whitespace](https://github.com/terryyin/open-dough/blob/1d2cadd28ad9ca63b02219a275792f7ead7769c7/docs/maintainer/project-maintenance-findings.md#dd-370)
- <a id="dd-371"></a> [Delivery typecheck first catches exactOptionalPropertyTypes after green proof](https://github.com/terryyin/open-dough/blob/1d2cadd28ad9ca63b02219a275792f7ead7769c7/docs/maintainer/project-maintenance-findings.md#dd-371)
- <a id="dd-374"></a> [Delegation brief softened the project's failing-test policy to "fix or report"](docs/maintainer/project-maintenance-findings.md#dd-374)

## Release finalization says "Do not push" while a release slice proves the remote tag (open, unqueued)

<a id="dd-427"></a>

### DD-427 — `release-version` stops at a local tag, but plan 470 slice 5 required `git ls-remote --tags origin v<next>`

### Occurrences

- Execution: SEED-236#show-ci-adapter-proof (before-cleanup `779d5f96a20dd5ddf671f0eaaf3f3624cefc61cd:.planning/slice-plans/470-show-ci-adapter-proof/PLAN.md`, first implementation commit 64588d69268974f9ff44513239da95ad1bc80b42)
  - Timestamp: unknown (2026-11-05, release `bc84cc196` after main CI on `514a70a54`)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.84 (installed `.claude/skills`)
  - Evidence: `.agents/skills/release-version/SKILL.md` step 6 "Do not push" and step 7 "do not claim it is Released from a remote source until the tag is available there"; plan 470 slice 5 proof named the remote tag; Terry's checkpoint go-ahead covered "cut the next patch release", so the coordinator pushed `bc84cc196` to main and `v0.3.85`.
  - Observed effect: the push rested on the checkpoint's wording rather than on the release skill; trunk had moved twice before the release (`66fefb7c8`, then `80029afc9`), so the release covered other stories' payload too.
  - Inference: the release skill could name the publication step (trunk push and tag push) for a request that includes publishing, and how to describe interleaved trunk payload in the changelog.

## A story-branch landed review journey ran at its timeout under external load (outcome pending)

<a id="dd-473"></a>

### DD-473 — `story-review-story-branch-landed.spec.ts` timed out at the 30 s default in focused runs beside other worktrees' suites

### Occurrences

- Execution: SEED-261#map-launch-completion-and-landing-test-data (plan 538-map-launch-completion-and-landing-test-data, first implementation commit d8961926c19dee65667673596e9f46f61d31869a)
  - Timestamp: unknown (2026-11-09, during slice 4 before `9addc7c44`)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.92 (installed `.claude/skills/dough-update/VERSION` in the execution checkout)
  - Evidence: The slice 4 implementer's focused selection timed out on `dashboard/tests/review/story-review-story-branch-landed.spec.ts:27` at 31.7, 32.4 and 34.4 s under load averages of 21 to 27 from other worktrees' Playwright runs. Base `9f5e2f29` passed at 16.8 to 29.1 s in a temporary worktree, and the change passed at 13.2 to 28.2 s. The spec drives a real start, `history-preserving-publication.mjs integrate` and retirement. It passed in both later full gates (2241 and 2257 passed) at lower load.
  - Observed effect: Three focused failures that the change did not cause, plus base and diff comparison runs to show that.
  - Inference: The journey's unloaded time is about half its timeout, so external load alone can push it past 30 s. Splitting the setup from the reviewed reading, or reusing a prepared integration, would restore margin. Load attribution rests on start and end load readings only (see DD-275).

**Response:** [SEED-287 completed](.planning/done/SEED-287_fit-dashboard-journeys-in-default-timeout.json). This record still lacks comparable loaded evidence for the landed review journey.

## Whole local suites under external load fail untouched journeys

<a id="dd-476"></a>

### DD-476 — Whole local suites at load 13–36 spent hours on load-only failures, and one hung job held the shared admission

### Occurrences

- Execution: SEED-261#map-project-configuration-test-data (plan 540-map-project-configuration-test-data, first implementation commit eefe28d82a86fdf380d0c0de63ce66ccb32886e5)
  - Timestamp: unknown (2026-11-09, whole runs from 10:03 to 16:12 +08:00)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.92 (installed `.claude/skills/dough-update/VERSION` in the execution checkout)
  - Evidence: Plan 540 required whole `npm test` and `npm run test:dashboard` before final delivery. At load 13–36 (a VM near 110% CPU plus other worktrees' suites), `npm test` passed 524/524 and 525/525 in 19 and 23 minutes. Dashboard runs failed 4 of 2,262 (68 min) and 8 of 2,271 (72 min) in journeys the change did not reach; the 8 failed files passed 16/16 at one worker. A merged-state `npm test` hung 47 minutes in `tests/support/local-test-suite-lifecycle.test.mjs` while holding `refs/dough/local-test-suite`; it was ended, and its `fs.watch` gate observation was repaired in `31fc793ac`. `scripts/test.sh` sets no per-job deadline. Hosted CI passed three of the four slice revisions.
  - Observed effect: about 5.5 hours of whole-suite time and two developer decisions; the gate was finally judged by one-worker reruns and hosted CI.
  - Inference: at this load the local whole-suite verdict mostly measures the machine; DD-473 is one such journey. Without a per-job deadline, a hung job blocks every worktree's whole runs. SEED-287 and SEED-286 address the journeys' cost.

- Execution: SEED-312#speed-up-touch-review-checks (plan 592; first implementation `205452d94e139561afe62ad7d3e65d42bba68063`)
  - Timestamp: unknown (between 2026-11-11 23:03 and 2026-11-12 00:41 +08:00)
  - Tool: Claude Code
  - Model: claude-fable-5-2
  - Open Dough release: 0.3.96 (installed `.claude/skills/dough-update/VERSION` in the execution checkout)
  - Evidence: A review-family run (`npm run --silent test:dashboard -- tests/review --workers=2`, 183 cases) at load 34–49 failed five cases the change does not reach, and they failed again at one worker: `backend-tests/review/story-review-completed-conflicts.spec.ts:73`, `tests/review/story-review-completed-merge-edits.spec.ts:11`, `tests/review/story-review-one-shot-choice-races.spec.ts:12`, `tests/review/story-review-one-shot-choice.spec.ts:13` and `tests/review/story-review-story-branch-landed.spec.ts:27` (DD-473's journey). Four passed the 30 s case budget and one a 5 s observation, with 2–4 s of Before Hooks. The same five files at one worker failed six cases on the base `58442ace8` (load 37 → 34) and the same five on the candidate (load 34 → 42). Hosted CI passed on `205452d94`, `d7622bc2b` and `b9d7cb61a`. In the touch spec itself, the case that runs first in its worker passed 30 s at two workers above load 36 on base and candidate alike, with 13–16 s of Before Hooks.
  - Observed effect: base and candidate attribution runs, and a two-worker comparison in which each side needed five attempts for three passes.
  - Inference: the same load-only class at one worker, above the 20–30 load that SEED-287 promises. Four of the five cases are not named in SEED-287's story.

- Execution: SEED-314#speed-up-landed-ci-repeat-checks (plan 595; first implementation `ad78d86495a1e808da9d40fb164b66e4d883b402`)
  - Timestamp: unknown (between 2026-11-11 23:35 and 2026-11-12 11:58 +08:00)
  - Tool: Claude Code
  - Model: claude-fable-5-2
  - Open Dough release: 0.3.96 (installed `.claude/skills/dough-update/VERSION` in the execution checkout)
  - Evidence: Plan 595's slices required three consecutive passes of a twelve-case family, base and candidate comparisons, and two-worker runs at load 20–30, while other worktrees held the one-minute load at 26–74. Slice 2's implementer made nine family runs and two 27-file comparisons in 1 h 44 min without three passes; slice 4's made seven family runs for one pass; slice 5's made eight base and candidate pairs in which the base passed none. Each gate then passed at the first attempt in a window at load 12–27: slice 2 in 7 minutes, slice 4 in 3, and slice 5's three two-worker runs and three passing pairs in 26 minutes under a script that read `uptime` and started each run only inside the profile. Besides the family's own cases, the reconciliation, follow-up reading, receipt boundary and admission specs, `tests/intent/intent-ci-follow-up.spec.ts:19` and `tests/intent/recently-done-ci-automatic-repeat.spec.ts:14` failed on base and candidate alike above load 33.
  - Observed effect: about four hours of delegated proof runs that could not settle their gate, against about 36 minutes of runs that did.
  - Inference: a gate that names a load profile is cheapest when its command waits for the profile; runs taken outside it only attribute failures to the base. The last two specs are named by neither SEED-287 nor SEED-319.

- Execution: SEED-330#make-ci-follow-up-automatic (plan 604; first implementation `5987387021227f7a89b1520917dcd3100564b0aa`)
  - Timestamp: unknown (2026-11-12, about 19:00–19:30 +08:00)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.97 (checkout-bound installed `.claude/skills/dough-update/VERSION`)
  - Evidence: focused runs, not a whole suite. The System settings journeys named by the consumer trace: `tests/configuration/project-remove.spec.ts:180` (heading wait after reload) and `tests/configuration/system-settings-openai.spec.ts:18` ("Status unavailable") timed out at 30 s at load 38–41 and passed at `--workers=2` at load 32; both run with no project rows, so the slice's removed row never rendered there. `intent-ci-follow-up.spec.ts:27` timed out at load ~69 and passed alone; its split belongs to SEED-324. Intent Coverage runs saw the follow-up admission and automatic-repeat cases time out at load 41–85 and pass at 33–44.
  - Observed effect: two classification reruns; the two Settings cases have no owning story since SEED-287 closed.
  - Inference: qualified match to this finding's dashboard load facet; the Settings pair is named by no active story.

- Execution: SEED-393#repeat-native-guidance-checks-on-real-story-examples (plan 674; first implementation d178ed635)
  - Timestamp: unknown (2026-11-17, evaluation runs between 12:30 and 15:45 +08:00)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: unknown (checkout-bound installed guidance at Take cc72d082c)
  - Evidence:
    - `npm run test:evaluation` at load 15–31 hit the 180 s job deadline in untouched suites, 2 jobs in one run and 15 in another. Among them were `delivery-evidence/proof-scheduling-native.sh`, `git-publication/git-publication-native-admission-closure.sh` and the baseline and admission-reuse checks. Each passed when rerun alone at load about 10.
    - `native-guidance-checks/native-guidance-check-supplier-watch.sh` failed its 10 s `wait_for` at line 59 in two whole runs. It passed alone, on the candidate and on clean HEAD.
    - Branch CI passed on every slice revision.
  - Observed effect: classification reruns and a delivery that rested on targeted proof plus CI. No whole evaluation run at that load was clean.
  - Inference: this is the evaluation family's facet of the same load class. The supplier-watch `wait_for` bounds of 10 s are a test defect under the failure policy, and no story owns them.

- Execution: SEED-339#delete-a-merged-claude-cloud-branch (plan 1024; first implementation `bc9f81d85f911de2585cb40c8cdbf53077946c88`)
  - Timestamp: 2026-12-21T14:50:51+08:00 (the wide run's start)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: unknown (checkout-bound installed guidance at Take `9c48877f4`)
  - Evidence: a wide backend run (`launches/`, `review/` and `observation/`, 1,289 cases) at a load the agent put at about 10–14 timed out three untouched cases at Vitest's 5 s default: `review/story-review-offline-sync.spec.ts:22` and `:54`, and `review/story-review-completed.spec.ts:71` (story-branch). The two files alone passed 19/19 with and without the change, `:71` in 1.3–1.7 s. All of `review/` passed 395/395 at load 4–6, and hosted CI passed on `b8f8d9aa6`.
  - Observed effect: two attribution reruns and one acceptance rerun, about two minutes of proof.
  - Inference: the backend 5 s facet, as in DD-617, but in one run without a second suite from the same agent.

**Response:** The per-job deadline and bounded process cleanup landed in
[SEED-289#name-a-test-job-past-its-deadline](.planning/done/SEED-289_name-a-test-job-past-its-deadline.json).
[SEED-287 completed](.planning/done/SEED-287_fit-dashboard-journeys-in-default-timeout.json). The observations above still include settings cases outside its scope and loaded runs without a comparable post-response result.

The supplier-watch readiness facet was repaired at `30962c927ab1e74dd69340a81aeb3178251151ce`: the external driver now waits on the model-ready FIFO after preparation and turn 1, instead of charging them to a 10-second poll. The same controlled readiness-clock fault failed before and passed after; the focused check and all 75 evaluation jobs passed under the maintained AC sleep guard. Later phase waits and native/job deadlines are unchanged. This response does not settle the broader loaded-run and Settings observations above.

## `start-origin-isolation` successive preparations exceeded the 30 s default under external load (outcome pending)

<a id="dd-479"></a>

### DD-479 — `start-origin-isolation.spec.ts` "successive preparations install current working-tree source without a persistent cache" timed out at 30 s at load 37

### Occurrences

- Execution: SEED-285#see-landed-ci-wall-time-history (plan 551-see-landed-ci-wall-time-history; first related implementation commit `215aa20d2ff9a6b348a565d1b2336acadeac16ab`)
  - Timestamp: 2026-11-09T13:44:43+08:00 (Playwright error-context directory `2026-11-09T05-44-43.467Z`)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.92 (installed `.claude/skills/dough-update/VERSION` at the claim `56f6d1221`)
  - Evidence: Slice 2's chunked `backend-tests/launches` run at `--workers=2` timed out on `dashboard/backend-tests/launches/start-origin-isolation.spec.ts:140` at 30.0 s at load 36.87. It passed alone at `--workers=1` in 24.3 s at load 36–44, and `dashboard/longest-first` records 11.2 s. The change touched neither the spec nor its setup, and the 623-test pre-delivery gate at load 6–15 passed it.
  - Observed effect: One focused-run failure the change did not cause, plus an isolated rerun to classify it.
  - Inference: Its real working-tree installations take over a third of the timeout unloaded and most of it under load. Reusing one prepared installation across the successive preparations, or splitting them, would restore margin.

- Execution: SEED-324#pass-landed-ci-repeat-checks-under-high-load (plan 599; first implementation `5fa058c0db92cd726fdc18c4b1c4c291451cf41f`)
  - Timestamp: unknown (2026-11-12 slice 8 refactor run)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.97 (checkout-bound installed `.claude/skills/dough-update/VERSION` at Take `095f2bff9`)
  - Evidence: `start-origin-isolation.spec.ts:140` reached the 30 s bound at load 40 → 46 at two workers beside `:40`, and passed alone in 20.4 s at load 43 → 42; the change did not reach its path.
  - Observed effect: one failure classified and routed to the developer.

**Response:** [SEED-332 completed](.planning/done/SEED-332_answer-fake-gh-reads-in-process.json). The retained in-process fake GitHub proof does not establish a comparable loaded result for this successive working-tree install case.

## A consumer selection built on the native import-closure tool drops crashed files (open, unqueued)

<a id="dd-463"></a>

### DD-463 — A reverse import-closure selection silently dropped importers

`tests/support/native-import-closure.mjs` exits 1 (ENOENT) on a test file whose string literals contain import-like text. A proof selection that walks every test file through it and skips failures omits those files without notice.

### Occurrences
- Execution: SEED-262#tighten-repository-description-facts (plan 532-tighten-repository-description-facts; first related implementation commit `a271e923b623811f5f13e9a63963b1a234413210`)
  - Timestamp: unknown (2026-11-08, slice 4 implementation)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.92 (installed `.claude/skills/dough-update/VERSION` at the claim)
  - Evidence: `node tests/support/native-import-closure.mjs . src/skills/dough-execute-plan/scripts/consumer-trace.test.mjs` exits 1 reading a fixture path from a string. Slice 4's reverse-closure selection missed `consumer-trace.test.mjs` and `consumer-trace-terms.test.mjs`, which import an edited fixture; a `git grep` cross-check found them. Plan 532 premise P5 ("264 files") came from the same walk.
  - Observed effect: The two missed files were added and passed; the whole `npm test` before landing covered any other omission.
  - Inference: The tool hashes native evidence closures and was used off-label for consumer selection; a selection built from it should fail on a crashed file, or be cross-checked with `git grep` on the changed module's basename.

**Responsibility (2026-11-10):** moved from DearDough.md during shared collection. `tests/support/native-import-closure.mjs` is this repository's test support, used off-label for proof selection; the shared guidance did not prescribe it. Source: `220026a4e1b8409ffa81f50cd8e3130945ff8472:DearDough.md`.

## An empty focused path list runs the whole local suite (open, unqueued)

<a id="dd-465"></a>

### DD-465 — An empty focused path list ran the whole local suite

`scripts/test.sh` with no path arguments runs the whole serialized local suite. A focused command built from a file list that silently came out empty therefore started a full run instead of failing.

### Occurrences
- Execution: SEED-262#migrate-backlog-scratch-repositories (plan 524-migrate-backlog-scratch-repositories; first related implementation commit `6c379369119c4bf540976b951a6d1a9aee88e9d7`)
  - Timestamp: unknown (2026-11-08, slice 4 baseline, after `898ef65d6` at 2026-11-08T21:26:21+08:00)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.92 (installed `.claude/skills/dough-update/VERSION` at the claim)
  - Evidence: The coordinator's `grep -lE ... tests/support/*.test.mjs tests/*.test.mjs | tee s4-files.txt` aborted on zsh's unmatched `tests/*.test.mjs` glob, leaving the list empty; `bash scripts/test.sh $(cat s4-files.txt)` then ran without paths (`scripts/test.sh:24` treats no arguments as the full suite) until the 600 s tool timeout moved it to the background, where it was stopped.
  - Observed effect: About ten minutes of a full-suite run under load 13-17 were spent on a two-run baseline of six files; the baseline was redone with `git grep` and a non-empty check.
  - Inference: A focused-run guard that refuses an empty list would have stopped this at once; later briefs added "never pass an empty list" by hand.

**Responsibility (2026-11-10):** moved from DearDough.md during shared collection. `scripts/test.sh` treats no path arguments as the full suite; the guard belongs to this repository's runner, not shared guidance. Source: `220026a4e1b8409ffa81f50cd8e3130945ff8472:DearDough.md`.

<a id="dd-486"></a>

## DD-486 — Playwright-only focused proof missed TypeScript test errors

Focused Playwright configuration selection passed; the commit hook's typecheck then refused `getByRole("textarea")` and possibly-undefined settings payload indexing.

### Occurrences

- Execution: SEED-295#inspect-project-configuration-in-dashboard (plan 570; first related implementation `65faeae3602e04fc924a7d86b21da5d2aa559720`)
  - Timestamp: 2026-11-10T08:50:00Z
  - Tool: Cursor
  - Open Dough release: 0.3.94
  - Evidence: `execution-increment-delivery.mjs fresh` returned `commit-failed` with TS2345 on `system-settings-client-configuration.spec.ts` (`"textarea"` role) and TS2532 on `system-settings.spec.ts`. Prior focused command `npx playwright test tests/configuration/system-settings-client-configuration.spec.ts tests/configuration/system-settings.spec.ts` had passed. Repairs then typechecked and the focused Playwright selection passed again before successful delivery.
  - Observed effect: one commit refusal after green Playwright; repairs stayed local and were included in the accepted increment.
  - Inference: When editing TypeScript test files, include `npm run typecheck:dashboard` (or the project's equivalent) in focused proof before guarded delivery, not only Playwright.

- Execution: SEED-305#keep-ci-wall-time-history-readable-across-dashboard-updates (plan 581; first implementation `c9c6c06453f04b8b6144a34a563fbda1327cc960`)
  - Timestamp: unknown (2026-11-11 execution; exact event time not retained)
  - Tool: Codex
  - Open Dough release: 0.3.94 (checkout-bound installed dough-update/VERSION at accepted Take cbed76e81)
  - Evidence: launch cf7e0024-2e9e-4725-83d5-51fda295de55; guarded fresh commit hook returned TS2345: aPublishedSource.with({id}) lacked required label and repository, although the compatibility Playwright check passed. Supplying the actual fixture source facts and rerunning the spec preceded accepted publication.
  - Observed effect: One commit refusal and another preparation pass; the typecheck gate contained the test-data typing defect without publishing it.

**Assessment:** Open Dough's Playwright selection and dashboard typecheck are
separate checks. The [repository proof guide](Distribution/tests/README.md#waits-fixtures-and-teardown)
documents the focused typecheck, and the commit hook caught both errors before
publication. Retain the two occurrences as project evidence. No new story is
queued.

<a id="dd-579"></a>

## DD-579 — A guidance walk scripted by the guidance's author confirms its own reading

The behavior review asks for one representative walk of a changed skill. An implementer who writes the guidance and then encodes it in a fixture script observes only their own interpretation. A reader who did not write it can expose ambiguities that this script cannot.

### Occurrences

- Execution: SEED-402#keep-client-finding-evidence-and-ids-stable (plan 704; first implementation `5cc62ffe53ea21452e60f22d3448322e773c7a4b`)
  - Timestamp: unknown (2026-11-18, slice 1 acceptance before `5cc62ffe5` at 2026-11-18T23:01:47+08:00)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.106 (installed `.claude/skills/dough-update/VERSION`)
  - Evidence: slice 1 implementer proof was its own `walk.py` applying the new collector section; the coordinator then sent a fresh agent only the guidance and rebuilt fixtures. That agent reached the same six outcomes and raised two wording gaps, both fixed before commit. The slice 2 brief required an independent walker from the start. That walker raised five open questions about how a recreated log represents recovered content (`bdcf715a2e826926a00b551498596e7a3ca6279c:.planning/slice-plans/704-stable-client-finding-records/PLAN.md` slice 2 accepted proof).
  - Observed effect: one extra walker run (~76 s) in slice 1; no rework of accepted behavior.
  - Inference: `.agents/skills/author-open-dough-skills/SKILL.md#behavior-review` could ask that the walk be performed by an agent that did not write the change, given only the guidance and the situation.

<a id="dd-617"></a>

## DD-617 — One implementer's concurrent Distribution and backend suites pushed two untouched backend cases past Vitest's 5 s default

### Occurrences
- Execution: SEED-418#attribute-every-workflow-session-record (plan 747; first implementation `e8231e9af`)
  - Timestamp: 2026-11-22T08:43:17+08:00 (both runs' start)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.110 (installed `.claude/skills/dough-update/VERSION` at Take `0648ff017`)
  - Evidence: worktree evidence `s7-dist.log.run.json` and `s7-backend.log.run.json` both start at 08:43:17. Load was 6.99 at start and rose to about 18 (`slice-7-report.md`). `review/ad-hoc-session-comparisons.spec.ts:31` (5059 ms) and `review/ad-hoc-branch-result-race.spec.ts:18` (5288 ms) timed out, and alone at load 17 they passed in 1.3–1.7 s (`s7-backend-rerun`). Earlier, the slice 3 CI repair saw `launches/declared-blank-launch-publication.spec.ts:23` at 5088 ms at load about 25 (515 ms in CI). That case was queued as SEED-421#stop-repeating-git-work-in-shared-publication, which closed at `762265fce`.
  - Observed effect: two false failures, a rerun and a flake disposition question to the developer.
  - Inference: plan 747's local gates name the runners but not serial runs. This is related to ODF-209 (concurrent proof load), but here the concurrency was inside one agent. Whether SEED-421's fix gives these cases margin is unchecked.

<a id="dd-703"></a>

## DD-703 — A full local test gate cannot reserve the host against focused heavy runs
Concrete defect — The plan's no-overlap gate was satisfied at launch but other worktrees started focused E2E tests during the full backend run. Full-suite admission excludes focused file selections (`fullSuiteSelection.mjs`).
### Occurrences
- Execution: SEED-476#split-the-agent-profile-script-by-responsibility (plan 991, first implementation `e866cfdd4`)
  - Timestamp: 2026-12-11T08:20:14.531+08:00
  - Tool: Codex
  - Open Dough release: 0.3.122 (installed VERSION at Take `89bf27b5b`)
  - Evidence: plan 991 at `adfefb9ad`, slice 2 backend reports: 6 five-second timeouts, host load 18–21 on 16 logical CPUs, concurrent worktree E2E processes; the same cases passed at about 1–2 s in one-worker diagnostic.
  - Observed effect: full 653 s run failed; a 1221 s single-worker full repeat passed 2352 cases with one existing opt-in skip. Required prelaunch checks did not prevent later contention.
  - Inference: a shared, sustained admission decision for expensive focused and full local work would address the observed gap; the precise workload threshold remains a maintainer decision.
  - Ownership: repository test infrastructure. Shared admission in `scripts/local-test-suite.mjs` serves full runs only; [`fullSuiteSelection.mjs`](dashboard/test-support/support/fullSuiteSelection.mjs) leaves focused file selections outside it. Related to [DD-617](#dd-617) (concurrency inside one agent) and shared [ODF-209](docs/maintainer/findings/ODF-209.md) (repair load beside a slice); neither establishes a shared cause. Moved from DearDough.md on 2026-12-14.

<a id="dd-618"></a>

## DD-618 — A failed Trunk closure in the owned-context evaluation surfaces only as the 180 s job deadline

### Occurrences
- Execution: SEED-418#attribute-every-workflow-session-record (plan 747; first implementation `e8231e9af`)
  - Timestamp: unknown (CI run 44962527796 on `59918676c`; coordinator notice at about 2026-11-22 07:40 +08:00)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.110 (installed `.claude/skills/dough-update/VERSION` at Take `0648ff017`)
  - Evidence: worktree evidence `ci-repair-44962527796.md`: `finish` returned `step: "git"` ("Author identity unknown") at once, but the controller's `wait_for cleanup` (360 s bound) and the fixture's cleanup watcher kept polling until the 180 s safety deadline. Diagnosis needed a live capture of the substitute claude stream. The fixture's `repository.git` had no commit identity, which a direct run masks with the developer's global identity (base passed directly in 42.3 s). Repair `534819515`.
  - Observed effect: an opaque timeout instead of the failing step, plus the diagnosis time.
  - Inference: a controller wait that ends on an observed `finish` failure, or one bounded below the job deadline, would name the step at once.

<a id="dd-621"></a>

## DD-621 — A new Distribution script module ships without its execution-payload entry until a refactor pass runs the install test

### Occurrences
- Execution: SEED-418#expire-published-session-records (plan 767; first implementation `c86dd3425`)
  - Timestamp: 2026-11-22T05:34:38Z (refactor run `s3-refactor-install`)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.110 (installed `.claude/skills/dough-update/VERSION`)
  - Evidence: slice 3 added `dough-execute-plan/scripts/session-record-pruning.mjs`; its consumer trace (`s3-consumer-trace.json`, terms on the changed functions) and 61-file suite passed without `src/install/open-dough-execution-payload.sh`. The refactor pass ran `Distribution/tests/installation/execution-payload-update.sh`, which failed `ERR_MODULE_NOT_FOUND ... session-record-pruning.mjs`; the payload line was added before delivery.
  - Observed effect: caught before publication; the refactor pass took about 25 active minutes, part of it this repair.
  - Inference: a trace keyed on changed symbols cannot reach the payload list that names files; a brief that adds a Distribution script file could name the payload declaration and `execution-payload-update.sh` as proof.
- Execution: SEED-413#fast-runtime-unit-cases (plan 879; first implementation `b7f5b8ff0`)
  - Timestamp: unknown (2026-11-27 +08:00, CI runs 45976416445 and 45993428532)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.116 (VERSION at Take `2daf9d041`)
  - Evidence: slice 3 removed the `serving-modes` icon case that `Distribution/tests/test-runner/dashboard-concurrent-runs.sh` selected by title, so both runs found no tests (repair `91d5f3c3b`); slice 7 added `dashboard/test-support/support/runnerSettings.mjs`, which `Distribution/tests/support/local-test-suite-checkout.mjs`'s copy list lacked, so the local-suite tests failed `ERR_MODULE_NOT_FOUND` (repair `ccafa3584`). Each slice's consumer trace and focused proof passed; only the Distribution shard caught them.
  - Observed effect: two branch CI repairs, each with a stash-and-restore pause of the next slice.
  - Inference: the same file-naming gap as above, now for test selections and scratch-copy lists; later briefs that named these lists and a title grep across `Distribution/tests` had no recurrence.

<a id="dd-649"></a>

## DD-649 — A backend selection that matches both Vitest and Playwright specs runs only the Vitest specs and exits 0

Concrete defect — `scripts/dashboard-group-run.mjs` describes a group run as the group's Vitest files plus, when the group names a Playwright config, its retained Playwright files. A focused `npm run test:dashboard:backend` selection that matched one converted Vitest spec and two still-Playwright specs ran only the Vitest spec and exited 0, so the selected Playwright specs went unproved without notice.

### Occurrences
- Execution: SEED-413#prove-session-retention-and-input-on-vitest (plan 874; first related implementation commit `a1ea886b4d7646da070e847687a1672be565b3ea`)
  - Timestamp: 2026-11-27T11:15:40+08:00 (refactor pass run `refactor-s3-focus`)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.116 (installed `.claude/skills/dough-update/VERSION`)
  - Evidence: `npm run test:dashboard:backend -- 'sessions/agent-launch-session-(refusal|kept-start|options)\.spec\.ts$' --workers=1` at `d8da4bcda` plus uncommitted slice 3 work printed only Vitest's `1 passed (1)` file and `2 passed (2)` tests and exited 0; `kept-start` and `options` were then Playwright specs. Selecting those two alone ran 12/12 Chromium cases.
  - Observed effect: the refactor pass noticed the missing cases and proved them separately; later briefs carried "prove still-Playwright specs in a separate selection".
  - Inference: the retained-Playwright `selects` check may reject an alternation regex that the Vitest filter accepts. An undetected skip would let a mixed migration selection report green with missing proof until the runner cutover removes Playwright from this group.

<a id="dd-635"></a>

## DD-635 — Native replay preflight misses the test sandbox boundary

The paid probe proved the Codex launch and accounting path. The baseline test command had only been checked outside the native write sandbox.

### Occurrences

- Execution: SEED-345#finish-slices-within-a-bounded-working-context (plan 794, first delivery `91f51dfd6`). Timestamp: 2026-11-23T09:40:40.616Z (first control backend command exit). Tool: Codex. Model: gpt-6.2-sol. Open Dough release: unreleased, pinned revision `417150eba820acdbea22917093414ccde4600d92`. Evidence: plan 794 accepted probe and trial proof, control `slice-1-backend-first.log.run.json` and `slice-1-local-fixture-recovery.md`, candidate `branch-backend-1.log.run.json` and slice 1 implementation receipt. Observed effect: both arms lost initial backend proof to the sandbox blocking the system process observer at teardown and independently verified local replacements. Inference: one representative test through the exact native sandbox could expose this prerequisite before paid replay. The delays attributable to the boundary were not measured.

**Responsibility (2026-11-30):** moved from DearDough.md during project findings maintenance: the native replay preflight and its paid trial belong to this repository's evaluation harness (`Distribution/evaluation/`), not shipped guidance; no shared contract failed. Source: `9b68ff6f8168359cc36d64e55136395803e0af53:DearDough.md`.

<a id="dd-644"></a>

## DD-644 — Desktop sign-in and native acceptance ran in different macOS contexts

Other — The tool shell could not read either native login from the macOS System launch context. The developer's desktop terminal could read both. The first Cursor runner also lost its PATH observer although the command executed.

- Execution: SEED-439#complete-story-linked-ad-hoc-sessions (plan 833, first implementation `dedb06bee`). Timestamp: 2026-11-26T13:46:44+08:00 (first desktop result). Tool: Codex. Open Dough release: 0.3.115; native payload candidate `6309fcc44`. Evidence: plan 833, `desktop-L7uMyw/result.json` and `desktop-cursor-Qonzqv/result.json`. Observed effect: Claude passed on the first desktop run. Cursor required another developer-run command with an observer at the project hook entry before both cases passed. Inference: preflight the same login context and fixture entry point that will be used for native acceptance before scheduling a cutover.

**Responsibility (2026-11-30):** moved from DearDough.md during project findings maintenance: the desktop sign-in context and native acceptance runs are this repository's host and acceptance setup for its own Dashboard; no shipped guidance prescribed the failing context. Related, without an established common cause: shared [ODF-476](DearDough.md#odf-476) records an observer process that could not read the GUI keychain. Source: `9b68ff6f8168359cc36d64e55136395803e0af53:DearDough.md`.

<a id="dd-650"></a>

## DD-650 — Moved `expect.poll` calls kept Playwright's text but lost its 5 s deadline under Vitest's 1 s default

Other — Plan 873 said to preserve the existing poll deadlines, and the slice 1 brief and acceptance checked moved assertions, not the engine's poll default. Locally under load every poll settled within 1 s, but on CI a runner replacement took longer.

- Execution: SEED-413#prove-cursor-runner-lifecycle-on-vitest (plan 873, first implementation `51bfa01ce`). Timestamp: unknown (CI run 45930129765 on 2026-11-27 +08:00). Tool: Claude Code. Model: claude-opus-5-5. Open Dough release: unknown (installed guidance at Take `ce49ecf76`). Evidence: `cursor-runner-build-proof.spec.ts:184` read `undefined` for the new build ID ([job](https://github.com/terryyin/open-dough/actions/runs/45930129765/job/140280681143)); the repair `d3ebee4f5` added `{ timeout: 5_000 }` to seven moved polls after a forced 1.2 s address delay reproduced the failure. Later briefs carried the rule, and slices 3–8 passed CI first time. Observed effect: one branch CI repair. Inference: every Playwright-to-Vitest move in the campaign that carries `expect.poll` shortens its deadline unless the conversion guidance names it.

**Responsibility (2026-11-30):** moved from DearDough.md during project findings maintenance: the Playwright-to-Vitest move is this repository's SEED-413 test campaign; the plan's preserve-deadlines rule was sound and the conversion lost it to Vitest's own default, a project implementation defect. Source: `9b68ff6f8168359cc36d64e55136395803e0af53:DearDough.md`.

<a id="dd-654"></a>

## DD-654 — A plan's local gate names `scripts/test.sh` for TypeScript specs the runner refuses

Concrete defect — `scripts/test.sh` accepts only `.sh`, `.mjs` and `.js` paths and refuses `.spec.ts` files, yet plan 878's local gate offered `scripts/test.sh <files>` for each slice's focused selection and the slice 1 brief carried it as the E2E command.

### Occurrences
- Execution: SEED-447#clean-up-story-linked-session-tests (plan 878, first implementation `93565f796`). Timestamp: 2026-11-27T16:05:30+08:00 (slice 1 brief). Tool: Claude Code. Model: claude-opus-5-5. Open Dough release: 0.3.116 (installed `.claude/skills/dough-update/VERSION` at Take `7f32e19b1`). Evidence: plan 878 "Local gate" decision; slice 1 Evidence "E2E specs run through `npm run test:e2e -- <files>`, because `scripts/test.sh` refuses `.ts` files"; later briefs named `npm run test:e2e`. Observed effect: one refused run in slice 1; no later cost. Inference: maintainer notes record the same gate wording in plans 670 and 796, so planning names the runner without checking which file kinds it accepts.

**Responsibility (2026-11-30):** moved from DearDough.md during project findings maintenance: `scripts/test.sh` and its accepted file kinds are this repository's runner, documented in `Distribution/tests/README.md`; shipped guidance names no runner, so the gate wording failed against project setup. Source: `9b68ff6f8168359cc36d64e55136395803e0af53:DearDough.md`.

<a id="dd-636"></a>

## DD-636 — The install payload selection test computes its expected paths through the installer (open, unqueued)

Concrete defect, project facet of [DearDough DD-636](DearDough.md#dd-636). `Distribution/tests/helpers/public-payload-fixture.bash` still sets `current_payload=$(read_release_payload "${fixture_repo_root}")`, so `install-public-payload.sh` derives its expected install paths from the installer function it tests. Plan 796 required those expectations to stay independent. Wrap-up Intent Coverage at `80087ac30` planted an enumeration fault omitting `references/`; `install-public-payload.sh` still passed and only `update-list-to-directory-release.sh` failed. The selection-owning test therefore cannot detect an enumeration defect it shares with the installer, although another test still does. Execution: SEED-423#derive-the-install-payload-from-the-shipped-directory (plan 796, slice 6 commit `1bfd44d3d`, 2026-11-23). The shared acceptance facet stays in DearDough.

**Responsibility (2026-11-30):** split during project findings maintenance. The remaining fixture defect is this repository's test code; the acceptance that kept it stays shared. Not queued: the enumeration fault is still caught by `update-list-to-directory-release.sh`, so the remaining cost is a misplaced owner rather than lost protection.

<a id="dd-612"></a>

## DD-612 — Board proof used the wrong width at layout breakpoints

Mounted Board checks passed locally and twice failed on Linux CI because their width assertions used a different element or ignored a classic scrollbar.

### Occurrences

- Execution: SEED-413#speed-dashboard-board-and-panel-proof (plan 758, first implementation `caffd17ddc119cf38cffb03c4c7ad53e1669290d`). Timestamp: unknown (the two repair records link to the failing attempts). Tool: Codex. Model: gpt-6.2-sol. Open Dough release: unknown (checkout-bound guidance at Take `c2dd0a1ed`). Evidence: `8dbc370a9034c8d35eb744036d059507510b23f9:.planning/slice-plans/758-speed-dashboard-board-and-panel-proof/PLAN.md` slices 2 and 6. A controlled 15 px track reproduced both failures. The 768 px viewport yielded a 753 px Board, and a separate 1185 px query container held a 1137 px Board. Repairs `e9687f54fa` and `3880060c0` observed rendered columns and preserved navigation and panel continuity. Observed effect: Two branch CI repair cycles interrupted subsequent slices. Both narrow reproductions and ordinary focused checks passed after repair. Inference: Exercising layout breakpoints with a consuming scrollbar before publication could expose the same class of assertion error. Time savings are unmeasured.

**Responsibility (2026-11-30):** moved from DearDough.md during project findings maintenance: the mounted Board width assertions are this repository's own dashboard tests, and no shared guidance failed. Source recovery: `2c947f3a16547ac8cb2e90d990450ac37feeac4b:DearDough.md`.

<a id="dd-668"></a>

## DD-668 — A revision stream's first answer waited 10 s on its durable confirmation record in CI (open, diagnosis round 2 of 3)

Other — the stream answers a check only once its confirmation is recorded (`committedBoardConfirmation` → `recordBoardConfirmation` → `replaceDurableJson`, with data sync, rename and directory sync). On one CI runner that step took about 10 s, past the default 5 s expect in `e2e/observation/revision-stream-return.spec.ts:94`. The cause is not yet known: either the disk or a stall of the whole server process.

- Execution: SEED-435#read-published-ci-inputs-from-local-git (plan 905, first implementation `514e91cc6`). Timestamp: 2026-12-01T06:02:21Z (stream open in the failing run). Tool: Claude Code. Model: claude-opus-5-5. Open Dough release: 0.3.117. Evidence: [CI run 46586796143](https://github.com/terryyin/open-dough/actions/runs/46586796143) on the story branch at `b5f23a3b7`, a trunk merge. The stream's `confirmedAt` was 21.416 and its first event was at 31.480. Locally it passed 30/30. A 6 s delay injected before the record write reproduced the failure 3/3. None of the stream-path files changed in the story. Round 2 (`46bbf1b0f`) added per-step timing for the record write and the event-loop delay to the opt-in revision observation trace, which is attached to E2E failure output. Observed effect: integration was held, then landed under the developer's one-off exception for this flake.
- Next: at the next CI failure of this spec, find the `board confirmation record <confirmedAt>` trace line. A slow sync step with a low loop delay means the disk stalled; a loop delay near the whole gap means the server process was starved. Then repair the cause; one authorized diagnosis round remains. A product option the developer has not yet decided is to answer before the sync, or skip it, when a check finds the same revision and branches.

## Frontend tester startup timeouts were not seen in a five-run capture window (open, unqueued)

<a id="dd-671"></a> [DD-671 — Five hosted frontend runs carrying the tester socket capture showed no startup timeout, so the stale-waiter cause remains unconfirmed](docs/maintainer/project-test-findings.md#dd-671).

<a id="dd-667"></a>

## DD-667 — Mounted layout proof passes under macOS fonts while CI's Linux fonts wrap a narrowed header

Other — a header control placed in a second grid column narrowed a story title. The whole mounted suite passed locally on macOS, and CI failed two above-the-fold checks by a sub-pixel margin because Linux fonts wrapped the title at 390px. Forcing Verdana in a scratch copy reproduced CI's exact value.

### Occurrences

- Execution: SEED-416#return-to-the-board-without-view-switches (plan 914, first implementation `f6037f41b`)
  - Timestamp: unknown (2026-11-30)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.117 (installed `.claude/skills` unchanged since update `5b3e649ff`)
  - Evidence: CI run 46424321185, `dashboard-frontend`: `intent-home-activation-scope.spec.ts:134,152` failed with `expected 121.0625 to be less than 121`. The local `s1-full-mounted` run passed 1007 of 1007. Repair `f6ff7e47` and `ci1-report.md` (Verdana reproduction).
  - Observed effect: one CI repair cycle with a stash and restore of the next slice's work.
  - Inference: local layout proof cannot settle text-width geometry that CI fonts change. A wide-font probe caught it locally.

**Responsibility (2026-12-07):** moved from DearDough.md during project findings maintenance: the mounted layout checks and their font-dependent harness are this repository's own dashboard tests (compare SEED-289#match-hosted-fonts-in-ci-container); no shared guidance failed. Source recovery: `a84fa3d4dfe0beaf819f0e621029557c0b09e39d:DearDough.md`.

<a id="dd-688"></a>

## DD-688 — Whole-run CI reruns hide earlier attempts' proof artifacts, so a planned multi-run timing comparison lost a sample
Other — Plan 978 slice 6 read `files[].durationMs` from three CI runs of one revision with reruns allowed. After `gh run rerun` of run 47434166287, the run's artifact listing held only the latest attempt's `ci-proof-fragments-distribution-tests-*-attempt-N`, so attempt 2's timings could not be downloaded once attempt 3 ran.
### Occurrences
- Execution: SEED-464#run-distribution-tests-in-one-fast-ci-job (plan 978, first implementation `02e652c3f`); 2026-12-04T22:08Z to 22:30Z, Claude Code 2.1.337, claude-opus-5-5, release 0.3.120. Attempts 2 and 3 ran back to back; only attempt 3's fragments remained. A fourth attempt replaced the lost sample. Effect: one extra 7-minute CI attempt. Inference: download each attempt's fragments before the next rerun.

**Responsibility (2026-12-07):** moved from DearDough.md during project findings maintenance: the per-attempt `ci-proof-fragments` artifact naming is this repository's own CI (`.github/actions/ci-proof-fragments`), and plan 978's rerun-based sampling was its own measurement design; no shared guidance prescribes comparing timings across reruns. Source recovery: `a84fa3d4dfe0beaf819f0e621029557c0b09e39d:DearDough.md`.

<a id="dd-694"></a>

## DD-694 — A Node case pinned macOS `cat`'s wording of a host diagnostic and failed on Linux CI
Other — Slice 2 of plan 986 restored the host reader's diagnostic for an unreadable VERSION by falling back to `cat`. The new case asserted the literal `cat: <path>: Permission denied`; GNU `cat` quotes a path containing a space, so CI failed while every local run passed. Matching uncertainty: DD-667 is macOS fonts versus Linux CI in mounted layout; this is a host tool's message format.
### Occurrences
- Execution: SEED-464#verify-update-decisions-against-recorded-baselines (plan 986, first implementation `b67927dee`); 2026-12-05T14:28:18Z (failed CI step), Claude Code, claude-opus-5-5, release 0.3.122. CI run 47530353950 failed "an unreadable VERSION keeps the host reader's diagnostic"; repair `38943a2d6` compares with the stderr the host's `cat` prints for the same file. Effect: one repair increment and one red branch run. Inference: the brief warned about Bash 3.2 but not about GNU and BSD tool output; the fixture's space in `client project` exposed the quoting.

**Responsibility (2026-12-07):** moved from DearDough.md during project findings maintenance: the case is a test-authoring defect in this repository's own Node suite; no shared guidance failed. Source recovery: `a84fa3d4dfe0beaf819f0e621029557c0b09e39d:DearDough.md`.

<a id="dd-676-local"></a>

## DD-676 local facet — Pointer-split dashboard Vitest instances are invisible to layout planning

The dashboard frontend runs a coarse-pointer default instance and a fine-pointer `desktopSpecs` instance over pointer-dependent CSS, and nothing surfaces that split to a planner writing a layout promise. Plan 945 (SEED-456#streamline-review-changes) proved alignment on one instance and shipped a 3 px misalignment on coarse pointers. The shared facet (proof omitted one alternative of the promise) stays at [DD-676 in DearDough](DearDough.md#dd-676). Covered by correction SEED-456#align-review-toolbar-and-panel-rows (plan 948); no new story. Recorded 2026-12-07.

<a id="dd-657"></a>

## DD-657 — Authored lint can hide fixable findings behind a TypeScript error

Concrete defect — The authored lint preview should return a usable diagnostic if it stops focused proof. In this run it reported a TypeScript serialization exception during ESLint's autofix preview, while read-only ESLint identified the source changes needed to continue.

### Occurrences
- Execution: SEED-436#check-feedback-maintenance-from-local-git (first implementation `5372d150`). At 2026-11-29T23:48:58.476Z in Codex on 0.3.117, ESLint 10.14.0 and TypeScript 6.0.3 crashed twice at `normalizeSlashes` during authored lint. Read-only ESLint exposed shorthand void cleanup and a needless async stub. Explicit bodies and a Promise-returning stub cleared the gate.
- Execution: SEED-413#hold-duplicate-start-gate (plan 910, first implementation `db2222137`). Timestamp: 2026-11-30T11:42:10.636Z (recorded failed run end). Tool: Codex. Open Dough release: unreleased repository guidance at `0f9598f67`, base 0.3.117. Evidence: Slice 3's `s3-focused` failed in the ESLint autofix preview at `normalizeSlashes`, pointing to the otherwise valid queued repository binding. The single-file read-only ESLint run exposed an unbound store method passed to a mock and a shorthand void callback. Observed effect: Repairing the mock callbacks let the exact authored gate and all seven Claude cases pass. The preview crash had hidden both findings.
- Execution: SEED-341#move-early-recovery-onto-held-claude-fixture (plan 928, first implementation `02bff7489`). At 2026-12-01T08:33:42.337Z in Claude Code 2.1.333 with claude-opus-5-5 on 0.3.117, authored lint in `s1-focused-a` crashed at `normalizeSlashes` under `no-unsafe-assignment` on an unchanged fixture line. Single-file ESLint exposed a `no-confusing-void-expression` in the changed fixture; fixing it cleared the gate.
- Execution: SEED-435#tighten-published-ci-input-proof-and-seams (plan 924, first implementation `51265ef7b`). At 2026-12-01T08:50:43.793Z in Claude Code with claude-opus-5-5 on 0.3.117, slice 1's `s1-focused-1` crashed in `no-floating-promises` at `normalizeSlashes` on an inline MakeMe `please()` passed to `writeFileSync`. Binding it to a `const` cleared the crash and exposed two real findings.
- Execution: SEED-336#stream-ci-follow-up-status (plan 927, first implementation `037de2d25`). At 2026-12-01T11:57:01.812Z in Codex (unreleased repository guidance at `c4bdea600`, base 0.3.117), two slice 1 authored lint runs stopped inside TypeScript `normalizeSlashes` on the stream observation map. Read-only ESLint located fixable shorthand void callbacks. Correcting them cleared the required authored gate and all 87 focused backend cases passed. Evidence is the slice 1 proof retained with the execution.
- Execution: SEED-353#declare-retained-landing-recovery-state (plan 929, first implementation `a95b28559`). At 2026-12-01T12:22:00.711Z in Codex on unreleased repository guidance at `9444be4a6` (base 0.3.117), authored lint crashed at `normalizeSlashes` twice, including after a passing dashboard typecheck. Read-only ESLint reported `source: source` as the sole fixable diagnostic. Using the shorthand cleared authored lint and all five retained-landing checks passed.
- Execution: SEED-353#declare-runtime-observation-repository-state (plan 935, first implementation `00e7f26d6`). Before 2026-12-01T14:07:37.564Z in Claude Code 2.1.333 with claude-opus-5-5 on 0.3.117, slice 5's first authored lint crashed in `no-floating-promises` instead of reporting; single-file ESLint exposed `object-shorthand` errors, and fixing them cleared the gate (`s5-focused1`).
- Execution: SEED-456#unify-review-scope-selection (plan 946, first implementation `7fb744ab6`). At 2026-12-02T08:48:15.784Z the first authored lint run in Codex on installed Open Dough 0.3.117 crashed in TypeScript `normalizeSlashes` with ESLint 10.14.0 and TypeScript 6.0.3. Three focused commands stopped before Chromium and the crash moved from the option type to an unchanged subject import. Read-only ESLint exposed `no-confusing-void-expression` on the new `onDefault` callback. The block callback cleared the same required gate. The first three run stems were `slice-1-frontend`, `slice-1-frontend-typed-option`, and `slice-1-frontend-compact-option`.
- Execution: SEED-353#declare-intent-review-repository-state (plan 938, first implementation `13c4f3552`). At 2026-12-02T09:30:16.612Z in Codex on repository guidance at `bd24b2016` (base 0.3.117), the slice 4 authored-lint preview stopped at `normalizeSlashes`. Three focused gate attempts stopped before proof. Read-only ESLint exposed a fixable shorthand void callback around shallow-history setup. Giving the callback a block body cleared authored lint and the Done browser checks passed.
- Execution: SEED-361#back-up-and-restore-dashboard-data (plan 959, first implementation `c4448f84f`). In Codex with installed Open Dough 0.3.118, authored lint crashed at `normalizeSlashes` in slices 4 and 7, first observed at 2026-12-03T07:57:45.105Z and 2026-12-03T08:27:12.315Z. Four slice 4 attempts stopped before the runner. Check-only ESLint exposed `prefer-template` in the usage spec and a shorthand void callback in the settings change. Fixing the source cleared the required gate. The accepted runs are `slice-4-usage-recovery-checked` and `slice-7-backend-checked`.
- Execution: SEED-413#prove-admit-drain-and-duplicate-gate (plan 901, first implementation `ce6285280`). At 2026-11-30T04:00:03.644Z in Claude Code with claude-opus-5-5 on 0.3.117, authored lint crashed at `normalizeSlashes` in `s5-focused-1` and `s5-focused-2`. Single-file ESLint exposed a shorthand cleanup passed to `onTestFinished`. An explicit body cleared the gate. (Row removed from DearDough before this maintenance; recovered from `170355b1c:DearDough.md`.)

**Responsibility (2026-12-07):** moved from DearDough.md during project findings maintenance: the crash is in this repository's own `scripts/lint.mjs --authored` (`eslint --fix-dry-run` with ESLint 10.14.0 and TypeScript 6.0.3), which is not distributed. It is not the shared ODF-329 delegation problem, though it blunts that response here (see [ODF-329's 2026-12-07 observation](docs/maintainer/findings/ODF-329.md#response-observation-2026-12-07-dd-657)). Eleven executions from 2026-11-29 to 2026-12-03, including 0.3.118. Source recovery: `a84fa3d4dfe0beaf819f0e621029557c0b09e39d:DearDough.md`. **Follow-up:** delivered 2026-12-08 by SEED-345#report-every-static-refusal-in-focused-proof (`602234635`, `fce735f0d`): `lint --authored` lints read-only without a fix preview and runs the hook's typechecks for script changes. Record any recurrence in later executions here.

<a id="dd-683"></a>

## DD-683 — Focused backend proof misses expanded parameterized case titles
Concrete defect — The backend runner's focused selection used a declared title template as an exact title. Vitest reported only the expanded case titles, so the runner refused the proof without executing the requested cases.
### Occurrences
- Execution: SEED-370#remove-interrupted-write-leftovers (plan 962, first implementation `56b1337777d768ef46114d36734193138404c292`). 2026-12-03T11:18:31.365Z, Codex, gpt-6.2-sol, guidance at Take `f327e6bb6`. `slice-2-without-busy-skip-final.log` reported zero cases and no result for `preview defers the busy ${name} ledger and retries after the writer publishes`. `groupProof.mjs` compares the selected title to the reporter's full names. After the spec registered two literal titles over one scenario, the scratch fault run executed both and observed the missing active temporary in each. Effect: an extra selection run and a registration change before proof was usable.
- Execution: SEED-395#richer-done-follow-up-card-cues (plan 963, first implementation `06d0e90ab`). 2026-12-03T12:12:00.739Z, Codex, release unknown (installed guidance at Take `2a28ab605`). The frontend runner's discovery listed the parameterized title template. Filtering for the expanded case with `--grep "a saved story target"` returned `No tests found` before Chromium ran. The file selector ran all three variants in the planned proof. Effect was one extra selection run for the optional regression check.

**Responsibility (2026-12-07):** moved from DearDough.md during project findings maintenance: the selection fault is in this repository's own runners (`dashboard/test-support/support/groupProof.mjs` exact-title match, and the frontend `--grep` path), not shared guidance. Two executions, one extra selection run each; no story queued. Source recovery: `a84fa3d4dfe0beaf819f0e621029557c0b09e39d:DearDough.md`.

<a id="dd-669-local"></a>

## DD-669 local facet — The repository's focused-proof preamble omits the typecheck its commit hook enforces

[AGENTS.md](AGENTS.md#test-automation) composes delegated focused proof as `npm run --silent lint -- --authored &&` before the runner, while `.githooks/pre-commit` also runs `typecheck:dashboard` / `typecheck:distribution` for staged sources. Five executions (plans 924, 935, 940, 972, 978; 2026-12-01 to 2026-12-04, 0.3.117 to 0.3.120) passed focused proof and then paid six refused deliveries on TS errors; each coordinator added the typecheck to later briefs, but the learning did not reach new sessions. The shared facet (delegated proof lacks a static check delivery enforces) stays at [DD-669 in DearDough](DearDough.md#dd-669), retained qualified at [ODF-329](docs/maintainer/findings/ODF-329.md#response-observation-2026-12-07). Recorded 2026-12-07. **Follow-up:** delivered 2026-12-08 by SEED-345#report-every-static-refusal-in-focused-proof (`602234635`, `fce735f0d`): `lint --authored` lints read-only without a fix preview and runs the hook's typechecks for script changes. Record any recurrence in later executions here.

<a id="dd-700"></a>

## DD-700 — Authored lint passes shell files the delivery formatter refuses

Concrete defect — [AGENTS.md](AGENTS.md#test-automation) puts `npm run --silent lint -- --authored` before focused proof so that the lint errors guarded delivery would refuse stop it first. `checkAuthored` in `scripts/lint.mjs` runs ESLint and the typechecks only; `shellcheck` and `shfmt` run in the fix, staged and whole-tree modes. A changed shell file therefore passes focused proof carrying findings the formatter refuses.

### Occurrences
- Execution: SEED-475#ad-hoc-work (plan 995, first implementation `a12606e30`); 2026-12-09, before `bd3d01a39` was committed at 03:20Z, Claude Code 2.1.340, claude-fable-5-2, release 0.3.122. Slice 3’s focused proof passed on `scripts/test-environment.bash` and three new shell checks. Delivery’s `npm run --silent format` then refused on SC2312: one command substitution inside `[[ ]]` and two passed as direct arguments. Effect: one refused delivery, then a second run of the 13-file focused proof and of the PATH-equivalence script after the substitutions were assigned to variables. No story queued.

<a id="dd-705"></a>

## DD-705 — Observe the native terminal draft before submitting a probe reply
Other — A rapid automated text and Enter sequence left the reply in the Codex Cloud composer. Watching the draft and submitting separately gave an observable exchange.
### Occurrences
- Execution: SEED-339#run-open-dough-tasks-in-the-cloud (plan 1007, first implementation `e35acefb4`)
  - Timestamp: 2026-12-15T13:15:53.297Z
  - Tool: Codex
  - Model: GPT-6
  - Open Dough release: 0.3.122 (installed at Take `fd848e01b`)
  - Evidence: plan 1007 at `991d096af`, native acceptance in slices 3 and 4, CLI 0.177.4. Timestamp marks the separate Enter trial.
  - Observed effect: checking the reopened thread first ruled out an already submitted reply. The agent echoed ELM528 in Refinement and OAK374 in Execution after separate submission.

**Responsibility (2026-12-21):** moved from DearDough.md during project findings maintenance: the rapid text and Enter sequence came from this repository's own probe of the Codex Cloud terminal, not from shared guidance. One execution, one extra look at the thread; no story queued. Source recovery: `75a69db9c941ca4ca90f57c26b0edd88602e8331:DearDough.md`.

<a id="dd-719"></a>

## DD-719 — A missing test prerequisite surfaced after the typechecks
Other — I delegated the focused shell command without checking which Bash the runner would find. Checkout lint had passed without exercising the runner.
### Occurrences
- Execution: SEED-010#land-a-launch-first-time (plan 1028, first implementation `2ec7c7ace`). 2026-12-31T03:41:47.394Z, Codex, gpt-6.3-astra, installed 0.3.125. The first authored lint and `execution-increment-fresh-context.test.mjs` command spent 120 seconds before `scripts/bash-floor.bash` refused /bin/bash 3.2. No case ran. With Homebrew Bash 5 first on PATH the repeated command reached the intended failing assertion.

**Responsibility (2027-01-03):** moved from DearDough.md during project findings maintenance: the Bash 5 floor is in this repository's own runner (`scripts/bash-floor.bash`), and [AGENTS.md](AGENTS.md#test-automation) places lint and the typechecks before it. Shared delegation guidance already asks for the runtime wrapper. Source recovery: `61e3158579cf5fa36451b6f168f8e4eace7d78f6:DearDough.md`. **Recommendation:** leave it. One execution and about two minutes; the refusal names the remedy. Reconsider if it recurs. The decision is Terry's.
