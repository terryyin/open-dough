## 0.3.125 - 2026-12-21

- Hosted Refinement and Execute Plan bind the start to the published revision verified at launch. A stale or missing launch input stops before an assignment is made. Hosted execution keeps progress and closure on a story branch until its normal checks pass and the branch integrates.
- The Board can save a backlog reorder alongside compatible incoming changes. A conflicting edit leaves the requested order available for review before retrying.
- In the source repository, the Dashboard starts Claude Code cloud refinement and execution from published project content, lets developers resolve unconfirmed starts, and reopens saved Claude sessions on claude.ai. Codex Cloud execution uses story branches and supports model and effort selection. Remote deletion of merged Claude Code cloud branches remains a follow-up after the host refused deletion during native acceptance.
- The Dashboard loads completed session history as views need it, and revalidates unchanged story notes without sending their bodies again. In the recorded production comparison, session reads dropped from about 443 kB to 28–40 kB per visit. The first usable card showed no clear speedup on the emulated slow link. [Measurement record](https://github.com/terryyin/open-dough/commit/24bd208a558445f480b680d723540b26c5126518).

The released payload contains 382 files. It adds 10 paths and revises 33. The installer and registered hook commands are unchanged.

Release-source and self-installation checks, authored lint, and 10 focused Distribution test files passed locally. [Hosted CI passed at `0db53176c`](https://github.com/terryyin/open-dough/actions/runs/50718905307). The source commits from there to the release baseline change planning and session records.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), the [native Codex Cloud and Claude Code results](https://github.com/terryyin/open-dough/blob/71b512f8c11422a9989cc936c6320fb84cca92a2/.planning/slice-plans/1010-run-tasks-with-claude-code-in-the-cloud/PLAN.md#5-replace-codex-cloud-trunk-delivery-with-branch-integration) cover the guarded starts, stale and missing execution inputs, and branch delivery. The Claude Code evidence also covers hosted Refinement and reopening the saved sessions. No native acceptance exception was used.

## 0.3.124 - 2026-12-20

- Execute Plan tells Cursor implementers to start from a complete Task brief without rereading the full skill. If the brief lacks a required detail such as the proof command, or the checkout differs, the implementer reports the gap before editing. Codex and Claude Code handoffs are unchanged.
- Product Backlog adds helpers for the Dashboard to validate a complete queue order, preserve surrounding Markdown and publish one reorder from a verified base. A changed backlog stops the save so the developer can review incoming work.
- In the source repository, developers can reorder Board cards and save explicitly. The Board defers hidden portraits and optional views, compresses large responses and reuses unchanged data across publications. Live latency over a roaming connection remains unmeasured.

The released payload contains 372 files. It adds one path and revises two. The installer and host integrations are unchanged.

Release-source and self-installation checks passed locally. [Hosted CI passed at `73f3f69fb`](https://github.com/terryyin/open-dough/actions/runs/50569988311).

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), the [Cursor Task review](https://github.com/terryyin/open-dough/commit/846b91ca8) verified the complete brief and the missing-command refusal. The comparison did not establish token savings. This release reuses the native evidence cited in 0.3.120 for unchanged host entry points. No acceptance exception was used.

## 0.3.123 - 2026-12-16

- The CI notification hook ignores Bash output lines that start with `CI_OBSERVER ` but are not observer receipts, such as await results and receipt lines cut short by the command that printed them. Claude Code no longer reports "PostToolUse:Bash hook failed" for them.
- Execute Plan takes queued work in the mode its published plan decides when the start supplies `--mode plan`, otherwise in Story Branch Mode, and refuses an explicit mode that contradicts the plan before the Take. Slice Planning shows how a plan states Trunk Mode.
- Delegation briefs and wrap-up require proof for every changed effect. Wrap-up returns a slice that lacks proof for any applicable row, even when a named gate passed. When a file is added, removed or renamed, executable proof also runs the consumers that enumerate files. A test case or guard removed as covered elsewhere needs a survivor observed failing on a fault on that case's own path, and Test Optimization plans carry those removal details.
- A project with a custom CI adapter can declare `ciPushExclusion`, which lets a records-only revision that its CI skipped inherit its nearest ancestor's attempt.
- Execution Retrospective reports useful practices with their evidence and limits and keeps them out of the process-findings log.
- Release selection, update decisions, payload comparison and installation records in the installer and updater run through checked Node modules, and host-hook registration plans its changes before writing. The refusal and recovery rules are unchanged. Product Backlog splits agent Git identity, profile publication and assignment rotation into separate modules.
- In the source repository, the Dashboard starts stories in their plan's mode, can start and return to Codex Cloud work, and launches Grok Build with its current CLI, models and reasoning effort. Several slow Distribution and E2E journeys were merged or removed after proof on their own paths.

The released payload contains 371 files. It adds four paths and revises 70. The release helper under `Distribution/src/install/` adds 18 modules and revises 14.

Release-source and self-installation checks passed locally. [Hosted CI passed at `6064ec21f`](https://github.com/terryyin/open-dough/actions/runs/49693756531), and the later source revision only adds a session record.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), host entry points and registered hook commands are unchanged. The installer, hook registration and CI hook changes are covered by deterministic checks for each host. This release reuses the native Codex, Cursor and Claude Code evidence cited in 0.3.120 without an exception.

## 0.3.122 - 2026-12-05

- Execute Plan and Story Wrap-up can use a CI run from an earlier push when the published workflow and Git history prove why the requested revision has no run. Receipts retain the requested revision's exact status and identify the inherited run. A failed read of that run withdraws the inherited result until a later poll verifies it again.
- Execute Plan and Dough Land shorten their guidance for launch, observation, delivery, and completion. The developer CI setup guide lives in `docs/ci-runtime-setup.md`.
- Product Backlog and the installer report concrete recovery steps for supplier-evidence refusals and destination collisions. The update skill explains how to recover from missing or edited installation records and files.
- Doughnut and Pygardon published Cucumber scenario outcomes and runtimes for Dashboard Intent. The source repository also moves distribution journey variants into focused rule checks and retains the representative delivery journeys.

The released payload contains 367 files. It adds four paths, revises 36, and retires one.

Release-source and self-installation checks, authored lint, 59 focused Node cases, and six installation and payload checks passed locally. [Hosted CI passed at `0be138bf4`](https://github.com/terryyin/open-dough/actions/runs/47464691067). The subsequent source revisions through the release baseline change planning records.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), this release reuses the native Codex, Cursor, and Claude Code evidence cited in 0.3.120 for the retained host entry points. The focused checks cover the shared CI inheritance and retry behavior. No native acceptance exception was used.

## 0.3.121 - 2026-12-05

- Playwright proof can select files for case details by literal suffix. Open Dough uses `.feature` and retains outcomes and runtime for every reported test file.
- The CI proof setup and custom CI adapter guides live in `docs/`. Installations keep the collector and the guidance for reading retained proof.
- Dashboard history reads share work across story cards, Recently Done bounds a stalled CI follow-up request, and Command+Enter submits and closes the terminal.
- The mounted Intent file test checks scenario names, outcomes, and runtimes through the Proof tab.

The released payload contains 364 files. Five paths changed and five guides moved into the source documentation.

Release-source and self-installation checks passed. [Hosted CI](https://github.com/terryyin/open-dough/actions/runs/47441404357) verified the E2E collector, including the case paths for all three tracked features. Nine focused Chromium checks passed for the mounted Intent page. The isolated collector kept both line results and their durations in schema-v2 proof.

The release reuses the native host evidence linked in 0.3.120 for its retained entry points under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md).

## 0.3.120 - 2026-12-04

- Story Wrap-up can finish a Trunk Mode closure when the published CI workflow excludes every changed path and the direct parent's current push attempt succeeded. The completion receipt identifies the parent as the validation source and preserves the closure's own undiscovered CI state. A missing or unproven exclusion still follows the ordinary completion rules.
- Dough Land uses a Dashboard follow-up's reporting reference to attribute its close when the launch has no landing context. A close that would reuse an already published native session record stops before publishing. Wrap-up seals evidence for the matching session and can refresh a borrowed default checkout after publishing the closure.
- CI proof collectors can record case outcomes by source line with `--by-case`. Dashboard Intent shows Gherkin scenario proof where the report contains it. Suites without line-level evidence still show their available file and entry totals.
- Dashboard Review can reopen expired published sessions and their recorded comparisons from confirmed Git history. The terminal offers **Submit and close** and accepts Command+Enter throughout its panel. An aborted Dashboard Git check reports a refused stop through the owning operation.
- Distribution tests run without Playwright or Chromium. Browser proof runs in the browser CI jobs, which retain their reports.

The Promoted payload contains 369 files. Five paths were added and 23 were revised. Dashboard, workflow, and test changes are in the source repository.

Release-source and self-installation checks, Dashboard type-checking, 21 focused Distribution checks, and 29 focused Dashboard backend cases passed locally. [Hosted CI passed at `5eaaf54d3`](https://github.com/terryyin/open-dough/actions/runs/47319107104). The subsequent revisions through the release candidate change only planning records.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), the [0.3.116 native handoff observations](https://github.com/terryyin/open-dough/blob/8c14cbaf19cb17896093c41e945093dd4aacaf30/.planning/slice-plans/833-complete-story-linked-ad-hoc-sessions/PLAN.md#slice-10-cut-over-the-story-linked-runtime) and the [0.3.118 native wait observations](#03118---2026-12-03) cover the retained host entry points. Focused deterministic checks exercise the shared closure, session attribution, and CI proof changes. This release reuses those native observations without an exception.

## 0.3.119 - 2026-12-03

- Execute Plan reports a missing exact CI run as undiscovered. Workflow path filters and ancestor attempts no longer supply a verdict for that revision. A project can still declare integrated-state validation from a later successful same-target revision that contains it. The Dashboard reports missing builds and keeps inferred results out of wall-time history. Production build qualification keeps its workflow path policy.
- Execute Plan can skip a fresh refactor pass for removal of unread private state after verifying that the diff preserves behavior, cleanup, and error handling.
- Dashboard System settings can run and inspect verified private backups. The running Dashboard checks daily, keeps the seven newest verified copies, and can restore saved configuration, launch history, and usage into an empty data directory. Production startup reclaims interrupted CI ledger writes, and the updater removes unused production deployments.
- The Dashboard opens a running session from its story card. Done cards show open follow-up counts, closed follow-ups open in their own Intent scope, and review diffs emphasize changed characters within paired words.

The Promoted payload contains 364 files. Fifteen paths changed and three were retired. The Dashboard, its restore command, and test changes are in the source repository.

Release-source and self-installation checks, the Dashboard type-check, 20 focused Distribution test files, 17 Dashboard backend cases, and all three Cursor scope E2E cases passed locally. [Hosted CI for `768638ce7`](https://github.com/terryyin/open-dough/actions/runs/47117476910) was pending at finalization. That revision includes the synchronization repair for the Cursor E2E failure in the preceding hosted run.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), this release retains the existing native host integrations. The [previous release's native observations](#03118---2026-12-03) cover those entry points. Focused deterministic checks cover the new exact-run and integrated-state behavior. No fresh native session was run and no release exception was used.

## 0.3.118 - 2026-12-03

- Execute Plan selects proof from the changed behavior and its callers. It retires the consumer-trace scripts, surfaces required proof conditions before launch, and can publish an owned CI repair while preserving unrelated plan edits. Start refusals include the recorded readiness reasons.
- Cursor uses foreground Shell or AwaitShell for proof waits and keeps the blocking exit-file fallback for surfaces without a native wait. CI observers can read the shared GitHub request owner's cooldown. Test Optimization simplifies the retained timing tables and points each gap to the relevant evidence.
- Blank Automatically land starts read the Dashboard's ready handoff for the matching native session. This requires a Dashboard revision that writes ready handoffs. Existing eligible launches gain a handoff on their next successful launch-record write. Shared-checkout closures use each launch's retained landing and preserve uncertainty where the acceptance order warrants it.
- The Dashboard can start one eligible next story named in a completed report when automatic start is enabled. It verifies published Git and the required CI state, and records held starts in Messages. Review changes opens selected sessions or a combined published comparison in Intent. Board, session, review, and CI follow-up cues use revision streams when available. Dashboard backend CI now runs on Node Vitest.

The Promoted payload contains 367 files. It adds three paths, revises 48, and retires six. Dashboard application and test changes ship in the source repository.

Release-source and self-installation checks, the Dashboard type-check, 13 focused Distribution test files, and 16 Dashboard backend cases passed locally. [Hosted CI passed at `0f6b693c7`](https://github.com/terryyin/open-dough/actions/runs/46995793747). The subsequent source revisions through finalization change planning records.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), the [25 November native Cursor proof](https://github.com/terryyin/open-dough/blob/64f91f4fa%5E/docs/maintainer/tool-workarounds.md#cursor-exit-file-proof-wait) covers AwaitShell exit delivery and a still-running result when the wait budget expires. The [0.3.116 native handoff checks](https://github.com/terryyin/open-dough/blob/8c14cbaf19cb17896093c41e945093dd4aacaf30/.planning/slice-plans/833-complete-story-linked-ad-hoc-sessions/PLAN.md#slice-10-cut-over-the-story-linked-runtime) cover the retained host identity and hook entry points. The current Dashboard cases verify the new handoff record, matching identity, withdrawal, and retained landing behavior. This release reuses those native observations. No release exception was used.

## 0.3.117 - 2026-11-27

- CI completion completes a Trunk Mode closure that changes only CI-ignored paths once trunk repairs another writer's failure on the run the closure borrowed: a later same-target green snapshot that contains the closure validates its integrated state. A failure on one of the execution's own registered revisions still blocks completion.
- Story-linked session guidance drops the duplicate Cursor identity path from the landing handoff, the transitional storyless-record guard and the claim checks that compared two files written from one object. The handoff and claim-closure instructions are shorter.
- The MakeMe convention documents continuing from a held value (`the<Shape>`) within its builder-use rules.

The Promoted payload contains 370 files. Eleven paths changed, with no additions or retirements. Dashboard and test changes are in the source repository.

Release-source and self-installation checks passed at `97c12c1ea`. [Hosted CI passed at `eeec1afb5`](https://github.com/terryyin/open-dough/actions/runs/45966948423); later commits change only planning records. A targeted Intent Coverage probe caught both ways of dropping the own-revision exclusion from the integrated-state change.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), no host integration is new or materially changed. The landing handoff keeps the identity path that the 0.3.116 Codex, Claude Code and Cursor sessions verified; only a duplicate Cursor path was removed. No fresh native session was run, and no release exception was used.

## 0.3.116 - 2026-11-26

- Dashboard starts open under a published Taken story. Follow-ups keep their source story, and published review uses each session’s recorded comparison.
- Blank Start waits for the first native input. The installed workflow carries Automatically land through the matching native session and retains each accepted comparison when a checkout serves multiple launches.
- Closed records with verified story membership retain their exact Review and reporting evidence. The cutover archives the other historical launches and preserves the existing feedback maintenance result.

[Hosted CI passed on the story candidate](https://github.com/terryyin/open-dough/actions/runs/45757487446). Release-source and self-installation checks passed. Actual Codex, Claude Code and Cursor sessions matched the retained handoff to the native identity and withheld it from a different identity. The post-landing migration rehearsal accounted for 3,821 rows and 16,948 files, retaining the one open launch and its exact landing receipt.

## 0.3.115 - 2026-11-26

- Execute Plan loads guidance as each step's prerequisites are met. It tells coordinators how to recover truncated authoritative passages and find a replacement when a named tool is unavailable. CI completion keeps managed recovery in the completion guide and retires the separate reference.
- Story Branch wrap-up requires the integration receipt's target ref when publishing a session record. It supports repositories whose trunk is named something other than `main` and uses the receipt's remote when it differs from `origin`.
- Dashboard Story Home shows CI and coverage for the selected story. Intent and Review changes share the selectable Files tree and offer a drawer on narrow screens. Story Notes confirm delivery to the native session, and Add Project discovers the default branch from Git. Dashboard coverage for launch options, attachments, and Story Notes now exercises typed backend entry points.

The Promoted payload contains 367 files. Four paths changed and one was retired, with no additions. Dashboard and test infrastructure changes are in the source repository.

Release-source, self-installation, Dashboard type-check, and five focused Distribution checks passed at `0c83777b1`. The focused checks cover payload links, ordinary removal of retired files, managed CI completion recovery and Story Branch session-record publication. [Hosted CI passed at `c3c21bfb0`](https://github.com/terryyin/open-dough/actions/runs/45723157518). [CI for the source candidate](https://github.com/terryyin/open-dough/actions/runs/45727889897) was running at the release check.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), the [accepted Codex startup traces](https://github.com/terryyin/open-dough/blob/73d7e84afc6f9597796993c2e39c7a81fc73db66/.planning/slice-plans/835-load-execution-guidance-for-the-current-phase/PLAN.md#accepted-slice-1-proof) cover the shipped Execute Plan entry. The candidate returned fewer guidance bytes with no truncation in the matched start. The comparison did not establish a reduction in total effort. A fresh Claude Code 2.1.332 session on 26 November loaded the candidate, verified Bash hook readiness, armed one observer on the fixture's Story Branch, delegated the slice and stopped the observer. The fixture's proof passed and its refs stayed fixed. The probe exercised startup and shutdown without a hosted CI verdict. Existing evidence covers unchanged discovery and hook registration. No release exception was used.

## 0.3.114 - 2026-11-25

- Installation now derives the complete payload from `Distribution/src/skills/`. Updates verify each installed root against its own release's inventory and accept ordinary updates from the newest or immediately preceding numeric release. Older installations require explicit force. An unchanged former Claude Code asynchronous wake hook is removed during update. Locally edited hook entries are preserved.
- Execute Plan, Dough Land, and session closure share Git publication and recovery. Retrying accepted work reuses its published revision. Claude Code completes CI through the shared operation and keeps the synchronous hooks for ready events. Codex supplier waits use longer calls on the same live cell.
- Product backlog guidance uses smaller checked commands and one Git adapter for merge and rebase. CI proof uses explicitly declared units and validates the corresponding fragments, summaries and scope before ranking results.
- Dashboard Review reads Taken and Done comparisons from published history, shows initial sync and retry, and keeps synced reviews readable if the origin is unavailable. Follow up can carry selected session evidence. Intent shows CI proof tied to the selected revisions. Isolated story-linked starts publish the Take before native dispatch. Existing ad hoc session migration and default-route admission continue separately.

The Promoted payload contains 368 files. It adds nine, revises 95 and retires 17. Installer, Dashboard and test changes are source changes outside the client payload.

Release-source and self-installation checks passed at `f7e970d14`, along with ten focused installation and CI runtime checks. Representative review covered upgrading a list-format installation, resuming an accepted publication and declining a backlog operation with incomplete evidence. [Hosted CI passed at `dd32ee127`](https://github.com/terryyin/open-dough/actions/runs/45592649789). [CI for the exact source candidate](https://github.com/terryyin/open-dough/actions/runs/45598160259) was still running when these notes were written.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), an isolated Claude Code 2.1.332 upgrade confirmed that the PostToolUse hook supplied readiness and the synchronous Stop hook ran successfully after retirement of the asynchronous handler. A native failure case observed one `complete-revision` call, a retained observer and a request for repair authority. The [Codex supplier-wait evaluation](https://github.com/terryyin/open-dough/blob/44c865eeb3a18ae7a91a0d49e08f1f680984e9e4/.planning/slice-plans/809-reduce-codex-wakes-during-supplier-watches/PLAN.md#revised-candidate) supplies the native expiry and publication evidence for the unchanged wait procedure. Existing native evidence covers unchanged host discovery and dispatch interfaces. No native exception was used. Freshness ordering and oversized-file reorganization remain open observations.

## 0.3.113 - 2026-11-23

- Custom CI follows one small project-command contract. The custom CI manual describes `discover`, `diagnose`, `proof` and `jobs` as provider-independent requests, with their limits and failure handling in one place. The rebuild trigger is documented as its own permission and request. The watcher, Dashboard and test-optimization reader share one discovery call, and proof and job reads share one answer check. The wire format and settings are unchanged, so existing `ciAdapter`, `ciRebuild` and integrated-state configurations keep working.
- Installs and updates no longer carry the opt-in CI reuse recipe scripts and their manuals.
- Dough Land and session records keep ad hoc and follow-up work under its Done story, including when the session is identified by its native session and title. A concurrent session close keeps its typed result. Delivery skips the fresh refactor pass for clean changes confined to the slice's own specs, and delegated proof may run project-scoped lint. Retrospectives classify their process findings and leave judgment on other improvements to humans.
- The Dashboard lets developers resolve conflicting session story associations, groups published sessions under their Done story, and compares Done and Taken stories with incoming trunk changes. Dashboard and test changes are source-only.

The Promoted payload revises 24 paths and retires seven, the CI reuse recipes and their manuals. No file is added.

The self-installation baseline passed at `28785ac04`. A disposable Pygardon checkout took the candidate install with its `ciAdapter`, `ciRebuild` and integrated-state settings unchanged. Its 56 adapter and watcher cases passed against the installed watcher, and its real command answered discover, proof, jobs and one fixture-admitted rebuild. The CI contract files are identical between that candidate and this release. [Hosted CI passed at `e47487a99`](https://github.com/terryyin/open-dough/actions/runs/45172833143). Later commits through the release change planning records and ADR 0003.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), the CI command boundary, session records and guidance changes use the existing host entry points. They have deterministic command, installation and Dashboard proof, so fresh native acceptance was unnecessary. At load average about 50, one Intent proof-reasons case timed out after its assertions passed. Its fixture setup bound is a test defect to correct later. The existing supplier-watch, freshness-ordering and oversized-file observations remain open.

## 0.3.112 - 2026-11-23

- Execute Plan reads the complete selected story and its approved amendments during delegation and proof acceptance. Open gaps stay in the plan's Story obligations. A plan that still links a legacy source review stops until its outstanding work and evidence have been carried forward.
- Publication recovery reuses the accepted revision and registers it with the caller's live CI observer. If that observer cannot be recovered, the caller reports the coverage gap. The release removes the standalone CI watcher and uses the shared test-entry selector for MakeMe.
- Dashboard Story cards open Review changes in Intent and reveal the first changed file. Intent explains historical and workspace comparisons and lets readers move between changed files. The Dashboard polls open Codex sessions and rechecks the selected session when its terminal reopens, preserving saved Done outcomes.
- Dashboard proof moves launch, Intent, and review cases to typed entry points and mounted views. Distribution removes unused helper commands and gives its slower browser checks more deadline headroom.

The Promoted payload contains 382 files, with 61 revised paths and nine retired paths. Dashboard and CI changes are source-only.

The self-installation baseline, 12 focused Distribution checks, and Dashboard type-check passed locally. Representative review covered a linked legacy plan with open obligations, recovery of an already-published revision, and reused host-hook registration. The [previous-release upgrade proof](https://github.com/terryyin/open-dough/blob/201585eeccbcf1f2c1a3870f2b16efc9187b1613/.planning/slice-plans/785-resume-existing-plans-after-upgrade/PLAN.md#2-resume-a-previous-release-project-through-its-normal-update) verified both skill roots and an unwritten repeat update. [Hosted CI passed at `1a1e22a0b`](https://github.com/terryyin/open-dough/actions/runs/45120506976). Later commits through the source candidate change planning and maintainer records.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), the existing discovery, hook registration, and host event interfaces reuse their native evidence. Plan migration and CI observer recovery have deterministic proof. Fresh native acceptance was unnecessary for these changes. The existing supplier-watch, freshness-ordering, and oversized-file observations remain open.

## 0.3.111 - 2026-11-23

- Land and Story Wrap Up publish per-session change records for refinement, execution, and follow-ups, including individual accepted ranges. A shared checkout keeps each launch's own close state, and a resumed close uses the original session. Records expire after 30 days. A retried record commit still removes expired records in the same commit.
- Dashboard review opens individual ranges and warns when their attribution is uncertain because sessions shared a checkout. Intent can compare a story or a selected run. Usage shows provisional tasks that are still awaiting a settled reading.
- Execute Plan reuses validation for an immutable publication candidate and checks the exact target after a successful push. The release retires three unused installed files and moves preparation fixtures into test support. Slice planning asks plans to cite each North Star topic that applies to their work.
- Dashboard proof moves more detailed cases to mounted views and typed entry points. Distribution CI redistributes its existing test shares to restore deadline headroom.

The Promoted payload contains 391 files. It adds nine, revises 26, and retires three. Dashboard and CI changes are in the source repository.

The self-installation baseline, fresh install, update, retired-path removal, and the two session recovery regressions passed locally. Representative review covered two closes in one shared checkout, a refused record commit followed by retry, and citing an applicable North Star topic in a plan. [Hosted CI passed at `aacf609cb`](https://github.com/terryyin/open-dough/actions/runs/45089114761).

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), discovery and hook registration reuse existing native evidence. The session-record and publication changes use the existing host entry points and have deterministic Git and Dashboard proof. This release adds no fresh native acceptance. The existing supplier-watch, freshness-ordering, and oversized-file observations remain open.

## 0.3.110 - 2026-11-21

- Dough Land publishes an accepted comparison as a session record when ordinary reviewed work has a Dashboard landing context. Other landing routes keep their existing publisher. The shared record identifies the accepted Git range and close time so another machine can review the published changes.
- Recently done lists published sessions from the selected project revision and keeps a single entry when the originating machine already has that session. A failed listing appears as a read gap. Open story cards can expand their own Done sessions while keeping the current work visible.
- Dashboard tests exercise delivery and landing decisions through typed inputs and use mounted components for Review, Intent and Settings. Distribution CI redistributes delivery-evidence checks across its existing jobs.

The Promoted payload contains 385 files. It adds the two session-record modules, revises three Dough Land guidance files and retires no paths. Dashboard and CI changes are in the source repository.

The self-installation baseline, focused install, update and publication checks, and Dashboard type-check passed locally. Scratch installation verified byte equality and a successful import in both skill roots. Representative review covered a Dashboard-launched landing, a native start without launch context, and work the remote refuses. [Hosted CI passed at `6cbaf1e24`](https://github.com/terryyin/open-dough/actions/runs/44891425962). The later promotion changes the payload declaration and extends the all-tools installation check.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), the existing discovery, installation and host-hook integrations reuse their native evidence. The shared session-record publication uses the existing Dashboard landing context and publisher and has deterministic Git proof. No fresh native acceptance was run for this release. Previously pending supplier-watch, freshness-ordering and oversized-file observations remain open.

## 0.3.109 - 2026-11-20

- MakeMe gives recurring test data a named builder example. Tests can refine the example before completion and read the identities they need from the result.
- Refactoring and proof planning use typed production entry points whose variants accept only the inputs and collaborators they need. Restructuring for testability preserves observable behavior. The proof guidance connects final-state promises to slice observations, traces affected consumers, and records the conditions for reusing evidence or running expensive checks.
- Dashboard Story Notes and ad hoc review tests exercise typed backend handlers in-process. Project Intent revision and CI history tests mount the relevant UI in Chromium. Dashboard groups combine Vitest and Playwright results, and test runs use disposable homes.
- Local lint runs ESLint with explicit TypeScript projects and checks independent ShellCheck files in parallel. CI still reports the dashboard type-check when lint fails.

The Promoted payload contains 383 files. Three guidance files changed, with no additions or retirements. Dashboard and lint changes stay in the source repository.

The self-installation baseline, ten focused Distribution checks, 18 Dashboard backend cases, and dashboard type-check passed locally. Representative guidance review covered refining shared test data, narrowing a review handler's inputs, and tracing typed revision replies to the mounted Intent tests. [Hosted CI for source candidate `f74789aea`](https://github.com/terryyin/open-dough/actions/runs/44666217990) passed.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), this release reuses native evidence for the unchanged installation, discovery, and host-hook integrations. No native exception was needed. Natural supplier-watch sampling and the previously pending native observations for freshness ordering and oversized-file reorganization remain open.

## 0.3.108 - 2026-11-19

- The Dashboard banner can return to the selected story or open a list of the ten most recent selections. Choosing a row follows the story across projects and preserves the Board or Intent perspective. History persists in the current browser when storage is available.
- Execute Plan gives Codex a shorter foreground-wait procedure. It starts the command once, resumes the same wait against the original deadline, and distinguishes caller deadlines from deadlines enforced by the command.
- Slice planning and refactoring map domain concepts directly across code, APIs, UI, persistence, and tests. Unit tests start at typed backend handlers, the smallest rendered UI that owns the behavior, or a CLI contract. External service substitutes use shared typed contracts.
- Planning and wrap-up keep enduring behavior in automated tests, architecture in code, operational setup in configuration, and architectural preferences in human-controlled ADRs. Wrap-up deletes realized North Star topics.
- Source tests share one declaration for browser group selection and CI checks. The runner fixtures include that declaration, completed-story review tests declare their Git histories, and Review changes journeys use a shared page object.

The Promoted payload contains 383 files. Nine guidance files changed, with no additions or retirements. Dashboard and test-runner changes are source-only.

The self-installation baseline, nine focused installation and browser-configuration checks, four runner fixture checks, dashboard type-check, and focused Recent stories browser tests passed locally. Representative guidance review covered resuming a yielded wait, choosing typed test boundaries, and retiring a realized North Star topic while preserving unfinished direction. [Hosted trunk CI passed at `5eb9dfddc`](https://github.com/terryyin/open-dough/actions/runs/44492475233). The source candidate `e300eb9c8` adds backlog and planning changes.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), this release reuses native evidence for the unchanged installation, discovery, and host-hook integrations. The [accepted Codex foreground-wait evidence](https://github.com/terryyin/open-dough/blob/5ecc84b8c26b6352370f5dc0ba790cbb963ab264/.planning/slice-plans/698-let-a-long-codex-wait-run-without-model-requests/PLAN.md#slice-2-accepted-verification) covers the same wait mechanism. Natural supplier-watch sampling and the existing native observations for freshness ordering and oversized-file reorganization remain pending.

## 0.3.107 - 2026-11-19

- Execute Plan keeps proof and CI waits inside the Codex host call where supported. If the host returns a live cell, resume that cell with its original deadline. The separate coordinator delegation experiment found a quiet wake and higher combined effort, so its overlay stayed out of the release.
- Source freshness finds the shared Git base that holds the Taken entry after a sibling or contributor merge. It reports an ambiguous base when eligible bases disagree on a compared story or plan record. It still cannot distinguish a story retaken by a different publisher.
- A recreated retrospective log recovers earlier finding IDs, aliases, and the allocation floor from Git history. Incomplete history that prevents safe numbering leaves the log absent.
- Cucumber and Playwright scenarios express one domain intent per step. Playwright setup, actions, and assertions go inside named steps. Shared guidance defines the step body limits and groups UI interactions in page-object calls.
- The Dashboard keeps an ad hoc session's own commits at Done and can discover a later manual delivery from an identified branch. Review details move behind a toolbar control and the Files sidebar remembers its width. The Token Index estimates rates for unrated models, marks the estimates, and excludes them from the median until rated. CI moves the retired Integrated UI group's coverage into the maintained suites and rebalances shards.

The Promoted payload contains 383 files. It adds two source-freshness modules, revises twelve paths, and retires none. Dashboard, CI, and maintainer tooling changes are source-only.

The self-installation baseline, eleven focused Distribution checks, and dashboard type-check passed locally. Representative review traced the Taken-base cases, recreated-log numbering, and the Cucumber and Playwright step boundaries. [Hosted CI passed for `fd6c41c43`](https://github.com/terryyin/open-dough/actions/runs/44464298941). The subsequent source candidate `d6159c217` adds a planning record.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), the unchanged installation, discovery, and host-hook integrations reuse their native evidence. The [accepted Codex foreground-wait evidence](https://github.com/terryyin/open-dough/blob/5ecc84b8c26b6352370f5dc0ba790cbb963ab264/.planning/slice-plans/698-let-a-long-codex-wait-run-without-model-requests/PLAN.md#slice-2-accepted-verification) covers controlled proof, CI, and supplier waits on the tested host profile. Natural supplier-watch sampling and the previously pending native freshness-ordering and oversized-file observations remain open.

## 0.3.106 - 2026-11-18

- Page-object guidance starts scenarios from one root and continues through the objects returned by actions. A disconnected step can resume from an explicitly assumed state. Inputs and expected outcomes stay visible in the scenario.
- Refactor guidance ties assertions to observable regressions and keeps checks that compare independent settings or executed results. Source tests that only matched guidance wording were removed.
- Dashboard Usage distinguishes Codex and Claude Code by mark shape as well as color and gives each displayed tool its own legend entries. Read errors clear when a new read starts.
- In a ready dashboard terminal on macOS, Command+Enter submits once and closes the panel when session activity confirms the handoff. If confirmation is unavailable, the panel stays open and explains the result.
- Dashboard CI runs the Frontend group in two shards and the Integrated group in one. Shared preparations use their own budgets so cold setup leaves the case budget available for the behavior under test.

The Promoted client payload contains 381 files. Two guidance files changed, with no additions or retirements. The dashboard and CI changes stay in the source repository.

The self-installation baseline, seven focused installation and release checks, dashboard type-check, and submit-and-close browser journey passed locally. The guidance review traced a Board-to-terminal-to-Board handoff and an observable test assertion that survives editorial changes. [Hosted CI passed all 17 jobs at `6366948d1`](https://github.com/terryyin/open-dough/actions/runs/44242166304), which carries the same payload. [CI for the source candidate `31a8a464a`](https://github.com/terryyin/open-dough/actions/runs/44244946998) was in progress when these notes were prepared.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), the unchanged installation, discovery, and host-hook integrations reuse their existing native evidence. Native observations for freshness ordering and oversized-file reorganization remain pending for their unchanged guidance. The [retained-proof evaluation](.planning/seeds/SEED-397-evaluate-recoverable-proof-evidence.md) still awaits a qualifying real execution.

## 0.3.105 - 2026-11-18

- Execute Plan keeps proof logs, full worker reports, and command records with the execution checkout until it is retired. The slice clock records the command, revision, working-tree state, timing, and result beside the log. Workers return a short verdict with links to the evidence for each promise.
- Proof guidance requires checking all readers of a changed output, including unchanged tests. Focused runs identify the variants they exercised and any readers still unverified. Test and refactoring guidance ties each assertion to the behavior named by its test.
- Dashboard follow-ups can attach waiting notes from a completed story. A note version is marked sent once the first input is confirmed. Recently done groups closed follow-ups under their source story, and Taken follow-ups can reveal the source card.
- Story Review highlights changed words in eligible diff lines and uses the Intent language hint when a file has no known grammar. Rewrites and large diff blocks keep line-level emphasis. A machine-local System setting controls syntax styling in Intent and Review.
- Source tooling adds explicit single-run and group-comparison contracts for agent-effort reports. Native guidance checks retain reusable case baselines. Dashboard CI moves several navigation and Intent checks to focused suites, and Distribution CI rebalances its test shares.

The Promoted payload contains 381 files. It adds two Execute Plan references, revises ten existing paths, and retires no paths. Dashboard, CI, and native evaluation tooling changes are in the source repository.

The self-installation baseline, six focused installation and release checks, proof-guidance and slice-clock checks, and dashboard type-check passed locally. Representative review covered recovery of a running command after output cleanup, acceptance from a short verdict and retained proof, and a changed output with unchanged readers in another suite. [Hosted trunk CI passed all 17 jobs at `73b6b3548`](https://github.com/terryyin/open-dough/actions/runs/44204591938). Changes from that revision through source candidate `dcccb1990` are planning records.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), this release reuses evidence for the existing installation, discovery, and host-hook integrations. [One real planned execution](.planning/seeds/SEED-397-evaluate-recoverable-proof-evidence.md) will evaluate how agents use the retained records and short verdicts after rollout. Native observations for freshness ordering and oversized-file reorganization remain pending for their unchanged guidance.

## 0.3.104 - 2026-11-17

- Save, dictate, edit, and delete story notes from the Board, Review changes, and Intent. File and line notes preserve the original comparison context, including after a workspace is removed. The dashboard machine stores notes outside the project repositories.
- Terminal dictation has its own control. The Prompts menu inserts five editable quick replies. Review changes removes the old snapshot marks.
- Usage import and refresh replace host-specific reader gaps when a session is reread, so repaired input files clear their warnings while surviving responses keep their usage. Historical gaps stored without a host remain in the store.
- Page-object guidance groups the mechanics of one user action in a single call and keeps the behavior under proof explicit in the scenario. Test and harness helpers use the same action-oriented names.

The Promoted payload still has 379 files. This release revises the page-object convention. Dashboard changes are in the source repository.

The self-installation baseline, six focused installation and release checks, and dashboard type-check passed locally. The guidance review covered saving a note, observing dialog closure as the subject of a scenario, and extending an existing page object. [Hosted trunk CI passed all 19 jobs at `c7eda48aa`](https://github.com/terryyin/open-dough/actions/runs/44039720644). The changes through source candidate `e30591d4b` affect planning records only.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), this release reuses evidence for the existing installation, discovery and host-hook integrations. Freshness-ordering and oversized-file native observations remain separately pending for their unchanged guidance.

## 0.3.103 - 2026-11-17

- Execute Plan records each slice's active time in its checkout. It carries the budget across handbacks, excludes commands run through the clock, and settles an ended session at its last clock command. Claude Code and Cursor report an overrun after the next tool call. Codex reports it on the next clock command. Time between the last clock command and an ended session can be undercounted.
- An unresolved slice or CI failure is investigated in timed evidence rounds, with a shared record and a stop after three rounds by default. Test review now narrows assertions to what each test promises, while retaining shared contract and output-shape checks where those are the subject.
- New Claude Code dashboard launches default to medium effort, with the requested effort visible in session and feedback-maintenance details. The dashboard can review retained landings from standalone ad hoc sessions in Recently done and keeps a story-linked follow-up with its Done story on the Board.
- Retained effort reports compare comparable Codex and Claude Code execution groups with coverage and ownership limits. Cursor reports transcript and tool activity. Claude Code usage counts nested background workers and reads transcript rows containing Unicode line separators. The Token index distinguishes work after a developer reply.
- Distribution CI moves installation checks into its first shard to give the remaining checks more time.

The Promoted payload has 379 files. It adds nine paths, revises thirteen and retires none. Dashboard and CI changes are in the source repository.

The self-installation baseline, six focused installation and release checks, 33 slice-clock tests and dashboard type-check passed locally. The guidance review covered resumed slice time, a diagnosis halted at its round limit, and narrowing assertions while preserving proof of a shared contract. [Hosted trunk CI passed all 19 jobs at `d288b03f9`](https://github.com/terryyin/open-dough/actions/runs/43877232315). The subsequent changes through source candidate `7ce6ee915` are planning records.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), isolated native sessions using the installed candidate on Claude Code 2.1.326 and Cursor 2026.11.13-eacade1 received the 17-active-minute overrun on the first tool call, with no repeat on the second and one recorded overrun per checkout. Earlier native evidence covers subagent hook delivery and Claude Code's existing explicit effort flag. The freshness-ordering and oversized-file native observations remain separately pending for their unchanged guidance.

## 0.3.102 - 2026-11-16

- When asked to watch a paused supplier, Execute Plan waits for changes to the named branch or story paths and reports only a publication or the deadline. Continuing a wait keeps its deadline and catches publications made while the previous result was being judged.
- Source review groups repeated descriptions of one observable promise and keeps independently testable outcomes separate. Acceptance records preserve the source conditions and qualifications. Consumer tracing requires evidence for each affected purpose, including the proof type and any gap, before dependent acceptance. Story Wrap Up queues deferred promises together before removing the spent story section unless the developer drops them.
- Dashboard Usage compares Codex and Claude Code on one chart, with separate coverage and rolling medians and optional equal spacing by task. The usage store preserves session contributions and avoids rewriting its history when a refresh finds no changes.
- The dashboard confirms its connection when the window returns, supports swiping between Board columns on mobile, and highlights code and markup in story-review diffs, including Markdown, JSON, CSS, and YAML. Project Intent charts CI time excluding runner waits and labels gaps where that measure is unavailable.
- Development CI uses fixed test patterns for its shards and runs lint and dashboard type-checking in a dedicated job. Maintainers can assess shard balance on demand. Native evaluation tooling, scenarios, and controlled checks have their own source directory.

The Promoted payload has 370 files. It adds the supplier publication wait command, revises nine guidance files, and retires no paths. Dashboard, CI, and native evaluation tooling changes are in the source repository.

The self-installation baseline, six installation and release-gate checks, twelve supplier publication wait tests, and dashboard type-check passed locally. The guidance review covered a publication arriving during judgment, a proof gap for an affected consumer, repeated source clauses with independent outcomes, and deferred promises at story closure. [Hosted trunk CI passed all 19 jobs at `46decc9b5`](https://github.com/terryyin/open-dough/actions/runs/43818955465). [CI for the exact source candidate `41c5ec468`](https://github.com/terryyin/open-dough/actions/runs/43825604242) was still running at finalization.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), this revision reuses evidence for the existing host wait, installation, discovery, and hook mechanisms. Real-use observations of model wakeups and cached input during the supplier wait are queued for [Codex and Claude Code](.planning/seeds/SEED-389-verify-silent-supplier-wait.md). Freshness ordering and oversized-file reorganization remain separately pending for their unchanged guidance.

## 0.3.101 - 2026-11-15

- Limit a new slice plan to eight slices. Split an over-limit feature story before readiness. During execution, splitting the current slice can raise the limit to ten. When work must stop, close a delivered outcome only if it has independent proof and can safely stand on its own; the remainder needs a separate authorized start.
- Give each slice 15 active minutes across handoffs and resumes. Time inside running commands, the refactor pass, and CI repair are excluded. The proof-wait guide uses existing host waits and a deadline, and asks execution to reassess repeated failures before trying again. Active time is still tracked by the agent.
- Move focused dashboard configuration, launch, session, and token-index checks to smaller suites, while keeping product-wide journeys in E2E. Add an opt-in revision stream trace for diagnosing stalled observations.

The Promoted payload has 369 files: one new proof-wait reference, 15 revised files, and no retired paths. Dashboard and test changes are in the source repository.

The self-installation baseline, payload declaration and links, public installation, execution payload update, all-tool installation, and host-hook checks passed. [Hosted trunk CI passed all 18 jobs at `60d0fe69a`](https://github.com/terryyin/open-dough/actions/runs/43687158526); the net changes after that revision only affect planning records. The behavior review covered over-limit preparation, a delivered split with independent proof, a stopped split with missing proof, and active-time carryover during a proof wait.

Under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md), this guidance revision uses existing host wait facilities and reuses evidence for unchanged installation, discovery, and hook integrations. No fresh native workflow acceptance or release exception is claimed. Freshness ordering and oversized-file reorganization remain separately pending for their unchanged guidance.

## 0.3.100 - 2026-11-15

- Shorten the skill descriptions loaded into agent context. Findings maintenance and triage stay available by explicit invocation and are excluded from automatic discovery.
- Ship the shared policy for failing and flaky tests. Test guidance now ties assertions to observable regressions, still checks agreement between independent sources, and reads expected configured values from their source. It also clarifies convention selection and synchronization without fixed sleeps.
- When automatic Intent Coverage is enabled, Story Wrap Up requests it only when the change or review exposes a risk to existing test protection. It records a shorter disposition when no new proof is needed.
- The dashboard retains aged-out launches, closes launches that return to the backlog, and reconstructs usage from retained Codex and Claude Code records with explicit task lineage. System Settings shows a refreshable Token index for completed Codex tasks, with cohort filters and task details. Incomplete or unpriced tasks stay out of the average.
- Consolidate CI jobs and publish Distribution Node test case counts. Frozen native comparison baselines can be reused when they still cover the requested comparison.

The Promoted payload has 368 files. It adds three paths, revises 25, and retires none. Dashboard and CI changes are in the source repository.

The self-installation baseline, payload declaration and links, public installation, execution payload update, all-tool installation, and host-hook checks passed. [Hosted CI passed all 18 jobs at `e1443b294`](https://github.com/terryyin/open-dough/actions/runs/43674920878). Subsequent source-candidate commits changed planning records.

Isolated Codex prompt input and Claude Code `/context` both showed the two maintenance skills in 0.3.99 and omitted them in the candidate, while their native registries kept both enabled for explicit use. Cursor's native slash menu offered both skills, and inspection of the installed Cursor build confirmed its request-context filter for workspace skills marked explicit-only. No hosted Cursor prompt was inspected. Freshness-ordering and oversized-file native observations remain separately pending for their unchanged guidance under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md).

## 0.3.99 - 2026-11-14

- Recover CI completion for an accepted revision after its observer expires or loses access. Recovery keeps the original completion deadline and prior actionable failures. Codex opens a fresh stream under the same coordinator. Cursor and Claude Code recover through the existing session identity. Expiry and transport failures have distinct explanations.
- Start a follow-up from a file or line in a Done story's diff. The dashboard checks the published revision and passes the selected file context to the new session. Recently done and session rows also surface review status, and Done and Intent use consistent labels for CI timing and failures.
- Clarify how execution reconciles compatible trunk amendments and when a developer must settle a conflict. The shared test guidance distinguishes product-wide E2E workflows from focused rules and describes when to extend MakeMe builders.
- Group source and tests under `Distribution/`, keep ordinary updates working from the 0.3.98 dashboard and updater, and publish Distribution, dashboard, and E2E checks in separate CI groups. Concurrent browser runs keep independent HTML reports. Maintainers can run frozen-payload native comparisons on two real-work examples. Those cases have native qualification on Codex.

The managed payload has 365 files. It adds seven paths, revises 37, and retires none.

[Hosted CI passed all 22 jobs at `c65215a22`](https://github.com/terryyin/open-dough/actions/runs/43587490956). Local validation covered the self-installation baseline, ordinary update and repeat from the published 0.3.98 helper, both native skill roots and hook settings, observer recovery, and the browser restart check. In an isolated Codex session using the native yielded-cell interface, the replacement stream completed the accepted revision, inherited the deadline, and preserved the ended observer. The Cursor and Claude Code recovery paths passed controlled session-identity checks. Freshness-ordering and oversized-file native observations remain separately pending. Host discovery and hook registration use the existing integration evidence under [ADR 0005](docs/adrs/0005-cross-tool-validation-accepted.md). No release exception was applied.

## 0.3.98 - 2026-11-13

- Production dashboards automatically follow up qualifying new Done landings. GitHub Actions and custom CI projects with `ciAdapter` and `ciRebuild` can request one full repeat of the original revision. The review shows both attempts against the saved timing reference. Refused, uncertain, and incomparable outcomes keep their explanation and the dashboard sends no second request.
- Ship the custom CI rebuild guide and the shared attempt transport used by the dashboard and installed CI proof readers. Open Dough verifies the contract with a fixture provider. Pygardon's trigger, proof updates, and real-provider check are tracked in its project.
- Mark stories as reviewed in Recently done, explain when a story needs refinement before execution, and recognize configured Java test sources in the shared Intent test selector.
- Cancel a closing dashboard's GitHub reads together and retain each call until its process exits. Reduce setup for dashboard checks of landed CI repeats and scoped timing history.

The managed payload adds two files and revises ten. No payload paths are retired.

The self-installation baseline, payload declaration, public installation, execution payload update, native evidence identity fixtures, and 18 focused Node tests passed locally. [Hosted trunk CI passed all 18 jobs at `fe0b17631`](https://github.com/terryyin/open-dough/actions/runs/43328451716). The subsequent changes before release metadata are planning records. Under ADR 0005, this release reuses Codex, Cursor, and Claude Code integration evidence for the existing installer, discovery, and hook mechanisms. Freshness-ordering and oversized-file native checks remain separately pending for their unchanged guidance.

## 0.3.97 - 2026-11-12

- Add opt-in MakeMe and browser page-object guidance per Intent test entry. Execute Plan passes the selected conventions to test authors, and Post Change Refactor applies them to implicated changed tests. Each convention is selected independently using the same file membership as Intent.
- Story Wrap Up uses worker completion notifications when available and bounds its remaining wait for an enabled Intent Coverage check. Closure still waits for the report and its dispositions.
- In the dashboard, mobile users can pause terminal output to select and copy text. Sessions started with a custom instruction leave the terminal closed. The Board keeps revealed Done cards clear of its sticky header, and launch attachment filenames are encoded for HTTP headers.
- Speed up dashboard checks for retained CI, provider rate limits, touch review, and Cursor sessions. Retained landed CI comparisons recover provider verdicts from saved accepted requests.

The Promoted payload adds 17 files and revises five. The installer groups its execution payload declaration and reads historical tagged declarations as data for ordinary updates. The repository's lint and formatting exclusions now cover the generated bundles in both installed roots.

The self-installation baseline, 20 focused checks, and generated-bundle lint checks passed locally. [Hosted trunk CI passed at `c21aef4ca`](https://github.com/terryyin/open-dough/actions/runs/43160244798). The subsequent candidate changes are planning records and the bundle exclusions.

Fresh Cursor acceptance covered ordinary update followed by authoring with both conventions, plus separate MakeMe and page-object refactoring probes with opted-out cases. The authoring test caught an intentionally wrong expected title. Under ADR 0005, the release reuses SEED-307's accepted Codex and Claude Code behavior and existing host discovery and hook evidence. The Intent Coverage wait uses the existing completion mechanism and the recorded same-story comparison.

## 0.3.96 - 2026-11-11

- Dough Test Optimization consults seven ranked approaches before proposing an experiment or writing a plan, and uses them when assessing recorded candidates. Choose and combine approaches for the measured bottleneck, seek better options where the project warrants them, and verify that the original behavior remains covered.
- Project Intent shows trunk timing history for a selected test location through the observed revision, preserves that history when the same revision is refreshed, and keeps test units and gaps distinct. CI entry links open the corresponding Intent location.
- Safari terminal prompt presets remain selectable, and OpenAI settings keep Save and Remove reachable when the key field scrolls into view.
- Dashboard watcher checks use smaller real deployments and observable events while retaining rollback, preview recovery, and native-launch drain coverage. Matched local runs including setup and teardown went from 138.77 s to 78.03 s.

The Promoted payload revises three existing Dough Test Optimization files. Dashboard changes are part of the Open Dough source.

The self-installation baseline, four focused repository checks, and representative guidance review passed. [Hosted trunk CI passed at `c6d2645e`](https://github.com/terryyin/open-dough/actions/runs/43006975923), followed by a planning-only assignment commit. Under ADR 0005, this patch reuses prior integration evidence for the existing installation, discovery, and host-hook mechanisms. The separately tracked freshness-ordering and oversized-file native checks remain pending.

## 0.3.95 - 2026-11-11

- Automatic Intent Coverage during feature-story wrap-up is now off unless the project's `.planning/open-dough.json` sets `intentCoverage: true`. Enabled wrap-up waits for the report and records evidence-backed follow-up dispositions before Done, cleanup, or retirement. Explicit review requests remain available. Reports distinguish caught faults, assertion gaps, confirmed missing test paths, and insufficient evidence, with a separate next proof action.
- Execution defers an already-selected process review until Intent Coverage reports and dispositions are available. Story Wrap Up completes that deferred review and no longer accepts its own `--process-retrospective` flag; Dough Land retains its flag.
- Intent CI review compares landed timing with a filtered recent-build average and can repeat an eligible slow landed build once, retaining the allowance across processes and restarts. Proof keeps gaps and test units distinct while presenting one row per location. Matrix-job timing, zero-test timing, frontend CI-proof publication, and compatibility with already-open dashboard versions are improved.
- Dashboard source adds system dark appearance, terminal prompt presets that insert editable text, project-configuration inspection, and selection of uniquely identified completed stories from ad hoc sessions. Cursor continuation submission and preparation-failure explanations are corrected, and source highlighting preserves reading position.
- Shared MakeMe builders now arrange more installation, native-host, GitHub Actions, CI-adapter and proof test data. CI retains named unfinished results at its test deadline and adds a dashboard shard.

The Promoted payload changes 20 files across execution, retrospective, Intent Coverage, story wrap-up and test optimization. It adds `dough-execute-plan/references/deferred-process-review.md` and `dough-execute-plan/references/other-completion-paths.md`; no payload paths are retired. Installer, discovery and host-hook mechanisms are unchanged.

Validation passed the self-installation baseline, payload declaration, public installation and execution payload update checks. [Hosted trunk CI passed all 18 jobs at `49201bc5`](https://github.com/terryyin/open-dough/actions/runs/42944546540); subsequent source-candidate changes are planning records only. The conventional guidance changes retain representative authoring reviews; the focused Intent Coverage handoff retains its four-arm Claude Code comparison, without claiming all-host performance or routine checking benefit. Unchanged installation, discovery and hook mechanisms reuse existing host integration evidence under ADR 0005.

Terry explicitly approved a one-release ADR 0005 exception for 0.3.95 on 2026-11-11 for [freshness ordering](.planning/seeds/SEED-053-native-guidance-acceptance/freshness-ordering.md) and [oversized-file reorganization](.planning/seeds/SEED-053-native-guidance-acceptance/oversized-file-reorganization.md). Native acceptance for both remains pending separately on Codex, Cursor and Claude Code; this exception does not authorize later releases.

## 0.3.94 - 2026-11-10

- Intent shows Landed CI wall-time history for the latest 20 builds, with build provenance, evidence gaps, and collected folder and file timing in Proof. Pending build and proof answers stay refreshable as results arrive, including after an interruption or restart.
- Done story Intent stays pinned to its published result. It can show the completed review while the retained workspace is still present or Landed CI proof is pending.
- `dough-test-optimization` ranks leads from retained CI proof and keeps test case and test file units separate. It reports gaps when proof is missing or belongs to another attempt, and records accepted costs beside the tests that incur them.
- Planned Story Branch execution checks trunk freshness and relevant named sibling landings before refactoring and expensive proof, then checks again before delivery. Planning and refactoring carry a cohesive reorganization decision when work expects to touch an already oversized file.

The Promoted payload changes 31 files across execution, slice planning, post-change refactoring, and test optimization. It adds 15 test optimization support files and retires no payload paths. Installer behavior, native discovery, and host-hook registration are unchanged.

Validation passed the self-installation baseline and the payload declaration, public installation, and new-path update checks. [Hosted CI passed at `6e04d687`](https://github.com/terryyin/open-dough/actions/runs/42725263249). The subsequent candidate changes only planning records.

Terry approved a one-release ADR 0005 exception on 2026-11-10 for [freshness ordering](.planning/seeds/SEED-053-native-guidance-acceptance/freshness-ordering.md) and [oversized-file reorganization](.planning/seeds/SEED-053-native-guidance-acceptance/oversized-file-reorganization.md). Native acceptance for both remains pending on Codex, Cursor, and Claude Code.

## 0.3.93 - 2026-11-09

- CI proof results now name their unit: a test case is one case outcome a runner reports, and a test file is one aggregate outcome for running a file. Summary schema version 2 keeps one evidence per unit for each proof location, with its own counts, time, untimed results, parts and file breakdown, so a location, even one path, can report both units without adding them together. `fragment --outcomes` takes `--unit case|file`, Playwright proof records count test cases, and `summarize --expect <entry>=<parts>:case|file` keeps a declared unit's missing part in that unit. Invocations without a unit keep working and read as legacy test results. Intent reads version 1 summaries the same way and never guesses a unit from the old `tests` or `checks` spelling. Each project migrates its own CI.
- Intent shows each unit on its own row in CI status, Summary and file Proof. Story CI comparisons compare one row per declared unit both builds report, each with its own difference, time, signed change and sort key, for example `5 → 7 test cases (+2); 1 test file (no change)`. Legacy results, different units and a unit only one build reports show both labelled ends and why there is no difference, never treating a missing unit as zero.
- Open Dough's own CI publishes its dashboard Playwright results as test cases and its shell and Node checks as test files.
- Project and story Intent share one persistent page, and CI comparisons use one signed language, scale and sorting from the story through location, folder and file evidence. Closing the Side panel keeps the selected story, Claude Code sessions can start with a chosen effort, and a comparison read lists each revision's CI runs once. Dashboard, backlog and launch tests arrange more domain data through shared MakeMe builders.

The Promoted payload changes 11 files: the CI proof collector in `dough-test-optimization`, including the new `ci-proof-evidence.mjs` and `ci-proof-options.mjs` modules declared in `install.sh`, its publisher reference and skill, the `dough-execute-plan` custom CI proof manual, and a behavior-preserving refactor of done-record reading in `dough-product-backlog`. No payload paths are retired. Installer code, native discovery and host-hook registration are unchanged.

Validation passed the self-installation baseline, the full Node suite (541 of 541) and the Intent dashboard suite on the integrated revision, and hosted CI on the story branch and on trunk. The trunk proof summary reports the dashboard entries in test cases and `tests` and `src/skills` in test files. The publisher guidance carries its representative behavior review of the GitHub Actions and CI adapter recipes. Under ADR 0005, the unchanged installation, discovery and hook mechanisms reuse the existing Codex, Cursor and Claude Code evidence. No native exception applies.

## 0.3.92 - 2026-11-08

- Intent locations can declare ordered file patterns with per-pattern syntax hints. A location can show Bash and JavaScript tests together, with highlighting selected per file and plain text for files without a supported hint. Intent uses compact location headers and can hide the file tree to make room for the reader.
- Recently done can start a follow-up with context from a completed story or session when terminal continuation is unavailable. The terminal also reports when text input is unavailable and accepts text before readiness confirmation.
- Backlog reconciliation preserves live agent profiles when completing work empties the agents directory. Merge and publication checks hold a candidate if a live profile was misplaced among done records. Story Branch delivery checks explicitly named sibling landings for changes the current slice still relies on.
- CI can recover pinned Node, shell lint tools and Chromium through alternate sources. Dashboard tests use explicit shared Git fixture data and more controlled polling and terminal observations.

The Promoted payload changes 13 files across `dough-product-backlog` and `dough-execute-plan`, including the new `product-backlog-misplaced-agent-profile.mjs` helper. No payload paths are retired. Installer code, native discovery, and host-hook registration are unchanged.

Validation passed the self-installation baseline, nine focused installer and release checks, and 55 publication, backlog, readiness and source-freshness tests. The completed delivery story supplies the representative walkthroughs for named sibling landings. Under ADR 0005, the unchanged installation, discovery and hook mechanisms reuse the existing Codex, Cursor and Claude Code evidence. No native exception applies.

## 0.3.91 - 2026-11-08

- Custom CI adapters can answer an optional `jobs` request for the selected attempt. Intent uses the longest job dependency chain to show CI time without runner waits alongside wall time in story comparisons. It explains unavailable or invalid timing while preserving the selected attempt's wall time and proof.
- Intent reads complete CI proof summaries up to 1 MiB from GitHub Actions and custom adapters, and shows a clear size error for larger answers. The collector still writes the complete report.
- Feature story wrap-up requests an Intent Coverage assessment and keeps the returned report or the reason it was unavailable in the done record. The dashboard shows it in the expanded completed-story summary.
- The dashboard uses compact source icons in CI comparison Build cells, improves CI Summary sorting and labels, and avoids redundant session listing reads for the Board. Dashboard tests prepare artifacts on demand and tighten fixture cleanup and synchronization.

The Promoted payload updates 14 files in `dough-execute-plan`, `dough-product-backlog`, `dough-story-wrap-up`, and `dough-test-optimization`. Payload paths, installation, discovery, and host-hook registration are unchanged.

Validation covered the self-installation baseline and 12 focused installer, payload, adapter, proof collector, and story closure checks. All 16 hosted CI jobs passed at source revision `ab423299cbc392194a324493e6660ad419b52da1` (run `42448499379`). The later trunk commit before tagging changes only planning records.

Under ADR 0005, this release reuses existing Codex, Cursor, and Claude Code installation, discovery, and hook evidence for the unchanged mechanisms. The wrap-up workflow uses the completed SEED-258 representative review and existing native Codex and Cursor evidence for the unchanged Intent Coverage invocation. No native exception applies.

## 0.3.90 - 2026-11-08

- Add `dough-intent-coverage` for explicit use during review. It introduces one plausible fault in a scratch checkout to see whether an existing test protects an important story promise, restores the checkout, and reports the evidence and cost. Its included Node helper measures elapsed time through report production. The assessment is returned to the caller.
- The dashboard's Intent CI tables group evidence labels, sort breakdowns by column, and distinguish each summary's own figures from its file breakdown. A done story can retry unavailable comparison proof and refresh a waiting landing when a later trunk build appears.
- Repository test changes restore default timeouts, synchronize observation and recovery tests on state, and share published agent profile fixtures between dashboard and script tests.

The Promoted payload adds `dough-intent-coverage/SKILL.md` and `dough-intent-coverage/finish-report.mjs`. There are no retired payload paths.

Validation covered the self-installation baseline and 13 focused release and installer checks, including ordinary update, both managed roots, host-hook registration, and delivery of new payload paths. Under ADR 0005, the release uses the completed SEED-258 native behavior checks for the same skill bytes in Codex with Playwright and Cursor with pytest. Claude Code reuses the story's ordinary-update and fresh-use evidence for the unchanged installation and discovery mechanism. No native exception applies.

## 0.3.89 - 2026-11-07

- CI proof file breakdowns retain the untimed check count when a file also contains timed checks. The collector sums the recorded durations for that file and marks the subtotal partial.

The Promoted payload updates one collector module. Payload paths, installation, discovery and host-hook behavior are unchanged.

Validation covered the 32 collector tests, a CLI fragment and summary with mixed timed and untimed checks, and the self-installation baseline. Existing Codex, Cursor and Claude Code integration evidence applies to the unchanged delivery mechanisms under ADR 0005.

## 0.3.88 - 2026-11-07

- Execute Plan obtains an independent review of the original story before the first implementation delegation and allocates each commitment before listing the slice's obligations. It reuses the review at acceptance while the source is unchanged and replaces it after a story amendment.
- When a slice requires hosted proof of its published revision, Execute Plan checks the exact accepted revision through the existing observer before marking the slice done. Failed, pending, unavailable, or mismatched proof leaves the slice planned. Delivery and watch cleanup have dedicated references.
- CI evidence handling distinguishes a completed failed attempt under a stale pending listing. The shared helpers also let dashboard callers inspect adapter attempts on other branches and classify path changes through the same rules as execution.
- Dashboard source adds before-and-after CI proof and timing comparisons for GitHub Actions and custom adapters, including time without runner waits. Comparisons distinguish the requested revision's status from the build supplying its proof, can use an equivalent ancestor for skipped landings or the nearest later trunk build for cancelled landings, and explain unavailable proof. The dashboard also lets users hide and show configured projects, includes landing and merge-resolution edits in completed-story review, and separates frontend and backend tests into their own Intent entries.

The Promoted payload adds three Execute Plan references (`deliver-the-change.md`, `obtain-source-review.md`, and `retire-owned-watches.md`) and updates Execute Plan and Story Refinement guidance and shared CI helpers. No payload paths are retired.

Validation: the self-installation baseline, 16 focused installer and release checks, and 82 targeted tests passed locally. Hosted CI passed on `ef97c5ec7465a25989177cefbc9b95952d358eb6` (run `42365856574`). Subsequent changes before finalization are planning records.

Under ADR 0005, the release reuses existing Codex, Cursor, and Claude Code installation, discovery, and hook evidence because these mechanisms are unchanged. The guidance changes retain their representative reviews, and the shared CI changes have regression coverage. The custom-adapter comparison was also exercised against live Pygardon proof. No native exception applies.

## 0.3.87 - 2026-11-07

- Retire local test-proof recording guidance from `dough-test-optimization`: remove the Cucumber, pytest, Vitest, `node:test`, and Playwright local-proof references from the Promoted payload and keep proof reporting centered on CI proof summaries.
- Extend CI proof fragments and summaries (`dough-test-optimization`) with optional `durationMs` and `untimed` counts (from `--outcomes --times` or finished Playwright attempt durations) and optional `fragment --by-file` repository-relative file breakdowns (`files`, `unassigned`, and `breakdown: true` on present summary parts) while keeping `schemaVersion` 1. `--playwright-record` partitions tests across one or more `--entry` paths, and summaries exceeding the 1 MiB GitHub Actions read limit are written whole and reported on stderr.
- Split custom CI proof-read documentation into `dough-execute-plan/manuals/custom-ci-proof.md`, count `ciAdapter` `attemptId` ambiguity across every attempt answered by `discover` before newest-per-check retention, carry optional `startedAt`/`completedAt` pipeline bounds on `ciAdapter` attempts and `run_started_at`/`updated_at` on GitHub Actions runs, and discover `not_required` ignored-only CI applicability ancestors across recent push runs of the selected workflow on every branch without falling back across a cancelled or failed nearer ancestor.
- Remove the 500-line `DearDough.md` threshold warning from `dough-execution-retrospective` while keeping the 1,000-line ceiling and priority-based overflow replacement, and clarify overdue delegated verification and local check selection wording in `dough-execute-plan` and `dough-slice-planning`.
- Dashboard and test suite (source only): remove local proof reading and runners; make CI status the Intent empty-selection homepage with CI wall time, per-entry execution time, aligned entry tables, CI file-breakdown entry/folder summaries, and restored file-level Purpose and Proof tabs; preserve Intent's shown reading and reading place across failed updates, navigation, and held new-revision notices; add selected-story CI timing and entry/folder/file summary comparisons for Taken and Done stories across trunk-first merges and fast-forward landings; resume last-held unfinished Cursor sessions on runner restart; gate session assignment history reads on open Session details; stop revision-stream checks after setup disconnect and surface freshness loss across repeated stream-open failures; and separate `dashboard/backend-tests` with feature-grouped dashboard journeys.

The Promoted payload adds `dough-execute-plan/manuals/custom-ci-proof.md` and `dough-test-optimization/scripts/ci-proof-figures.mjs`, removes `dough-test-optimization/references/{cucumber,pytest,vitest,node-test,playwright}-proof.md`, and updates existing `dough-execute-plan`, `dough-execution-retrospective`, `dough-slice-planning`, and `dough-test-optimization` guidance and scripts. Installer, discovery, and host-hook mechanisms are unchanged apart from these added and retired payload paths.

Validation: the self-installation baseline check passed before metadata changes. All 16 focused release/installer checks and 57 unit tests in the changed `dough-execute-plan`, `dough-execution-retrospective`, and `dough-test-optimization` scripts passed locally. Hosted CI passed source revision `328b316e931db00f7f2f8427b6bf0050ab27e5cc` (run `42269123525`); the release and rollout commits are observed separately.

Under ADR 0005, unchanged Codex, Cursor, and Claude Code installation, discovery, and host-hook mechanisms reuse their existing integration evidence documented in 0.3.82. Conventional guidance and shared runtime changes use their representative authoring reviews and deterministic regression proof. These deterministic checks are not fresh native-host acceptance; no native exception is claimed.

## 0.3.86 - 2026-11-05

- Dashboard test reliability (source only): measure the rate-limited revision-stream journey's retry window after the page shows GitHub's answer, matching when the server starts its wait. The shared directed-wait guidance now explains the same boundary.
- Complete the SEED-236 CI-adapter proof story records and assign its bounded correction for repeated adapter attempt identities; that correction remains in progress.

The Promoted payload is unchanged from 0.3.85. No payload paths are added or removed; installer, discovery and host-hook mechanisms are unchanged. The rollout installs the same released guidance under the new release identity.

Validation: the self-installation baseline check passed before metadata changes. Eight focused checks passed for all-tool installation, payload comparison, self-installation baseline, release finalization, project-settings preservation, payload declaration links, host-hook registration and latest-release pinning. All three tests in the affected revision-stream dashboard spec passed locally. Hosted CI passed source revision `a166534a864a200a76d6a7ccc7996ad5d29701e6` (run `41984755530`); the subsequent assignment-only commit, release and rollout commits are observed separately.

Under ADR 0005, the unchanged Codex, Cursor and Claude Code installation, discovery and host-hook mechanisms reuse their existing integration evidence documented in 0.3.82, and the unchanged payload retains 0.3.85's behavior evidence. These deterministic checks are not fresh native-host acceptance; no native exception is claimed.

Maintainer exception (Terry, 2026-11-05): correct the erroneous unpublished local `v0.3.86` tag created after a concurrent main advance stopped metadata preparation. The incorrect local tag was deleted with explicit approval before finalization; no incorrect tag was published. This one-time exception does not permit changes to other release tags.

## 0.3.85 - 2026-11-05

- Test optimization's CI proof collector names a CI adapter's attempt: `fragment` and `summarize` take `--attempt-id <text>` instead of the GitHub Actions `--attempt` and `--run-id`. A fragment or summary names exactly one of the two identities, and `summarize` collects only fragments of the same attempt and revision. Summary `schemaVersion` stays 1, so every existing GitHub Actions summary stays valid.
- The CI adapter protocol gains an optional `proof` operation, asked only by the dashboard. Its request names the check and the attempt (`runId`, `attemptId` as text, `sha`), and it answers `{"summary": …}` or `{"unavailable": "<reason>"}` under the existing 20-second timeout and 64 KiB stdout limit. The execution observer, `discover` and `diagnose` are unchanged. The custom CI manual documents the operation, and the CI proof summary reference now guides a `ciAdapter` project to write its fragments and summary in its own CI job and serve them through its adapter, instead of stopping.
- Dashboard (source only): Intent → CI status shows a `ciAdapter` attempt's CI proof below its verdict, read through the project's adapter (for a running result, its completed ancestor's). When there is none it says why in one line: the adapter answered no proof read (with its error), the adapter's own unavailable reason, an invalid summary, a summary of another repository, attempt or revision, or an attempt that is ambiguous at its revision. The verdict is unchanged. Revision checks share one settled Git listing across a project's pages in the reuse window. The closed Sessions toggle shows working and attention counts. The phone terminal toolbar pastes clipboard text and images.
- Test optimization gains a `node:test` proof reference (`node-test-proof.md`) beside the pytest, Vitest, Cucumber and Playwright references, for recording `node:test` proof that Intent reads.
- Dashboard (source only): Intent also recovers failed Intent locations, settings and candidate reads automatically on the page's recovery schedule, and reads published `node:test` proof. Revision-stream cancellation is observed before hidden quiescence is checked, and abandoned machine JSON locks of a dead owner are reclaimed.
- GitHub requests (refactor only): `GitHubRequests.scope()` is the one source of a request's API host and login key.

The Promoted payload adds `dough-execute-plan/scripts/ci-command-run.mjs`, the adapter runner split out of `ci-command-adapter.mjs`, and `dough-test-optimization/references/node-test-proof.md`. It also changes the existing `ci-command-adapter.mjs`, `github-requests.mjs`, `custom-ci.md`, and the `dough-test-optimization` SKILL, `ci-proof-summary.md` reference and `ci-proof-*.mjs` scripts. No payload path is removed, and installer, discovery and host-hook mechanisms are unchanged apart from this new payload declaration.

Validation: the self-installation baseline check passed before metadata changes. Full `npm test` and the dashboard suite (2054 passed, 1 skipped) passed locally on the story branch, and the landing's affected checks passed on the merged candidate: dashboard typecheck, the collector, adapter and proof-read node tests, `execution-payload-update`, payload declaration links, and 37 CI proof, CI status and launch base-CI dashboard specs. Hosted CI passed on main at 514a70a, after a test-only repair of a Sessions sidebar journey timeout and one rerun of a node test shard cancelled on a degraded runner, and at 4055e1a.

Under ADR 0005, unchanged Codex, Cursor and Claude Code installation, discovery and host-hook mechanisms reuse their existing integration evidence documented in 0.3.82. These deterministic checks are not fresh native-host acceptance; no native exception is claimed.

## 0.3.84 - 2026-11-05

- Test optimization gains proof references for pytest, Vitest and Playwright, plus a CI proof summary recipe with collect, fragment and summary scripts, so projects can publish one CI proof summary per run attempt. Pytest parameter rows are ordered by parameter id. Checks outside every proof entry stay out of CI proof counts.
- Story Wrap Up allocates post-execution commitments to lifecycle owners and carries them through closure, using a new lifecycle-commitments reference. Every delivery path goes through wrap-up's refactor step, and records-only or already-traced deliveries record a refactor disposition.
- Execute Plan carries a slice's premise rows into the delegation brief, names the retained landing for trunk steps in Story Branch plans, and reports readiness by the unverified input or host condition. Slice planning settles decisive premises in the form and profile the slice uses. GitHub request handling describes only a mid-request owner loss as a lost connection.
- Dashboard (source only): Intent reads pytest, Vitest and Playwright proof and shows the selected run's CI proof with explanations when it is unavailable. Revision-check answers stream from the authenticated read boundary, and the Board shows when that stream loses freshness. Running Cursor sessions are queried about once per second. Proof snapshots of up to 32 MiB can be read.
- Test environment (source only): every check clears inherited Git repository-location variables, such as an alternate object store, so local update fixtures behave as they do in CI.

The Promoted payload adds four `dough-test-optimization` references (`pytest-proof.md`, `vitest-proof.md`, `playwright-proof.md`, `ci-proof-summary.md`), four `dough-test-optimization/scripts/ci-proof-*.mjs` runtime scripts, and `dough-story-wrap-up/references/lifecycle-commitments.md`. It also changes existing execute-plan, land, post-change-refactor, bug-fixing, product-backlog, slice-planning, story-wrap-up and test-optimization guidance and scripts. No payload path is removed, and installer, discovery and host-hook mechanisms are unchanged apart from these new payload declarations.

Validation: the self-installation baseline check passed before metadata changes. Fourteen focused checks passed: all-tool installation, verified no-write update, update adding new payload, dropped-file removal, self-installation baseline, release finalization gate, project-settings preservation, guidance payload, payload declaration links, the runner CI-environment check, the CI proof script tests and lifecycle-commitments guidance. Hosted CI is observed separately.

Under ADR 0005, unchanged Codex, Cursor and Claude Code installation, discovery and host-hook mechanisms reuse their existing integration evidence documented in 0.3.82. These deterministic checks are not fresh native-host acceptance; no native exception is claimed.

## 0.3.83 - 2026-11-02

- Read legacy planning identity evidence without treating readable context as missing allocation data. Preserve numeric reservations from metadata and filenames and recover explicitly declared identities across material historical versions, including nonnumeric identities.
- Report a previously declared legacy story through `history.story` and `in-history`, so it cannot be mistaken for an unused identity. Malformed declarations and unreadable evidence remain visible gaps; evidence reading stays read-only.
- Keep declaration syntax in the existing identity module and verify the behavior through both installed native roots after the release source is removed. Source-only test maintenance retains paced dashboard-read and suite-admission timing guidance.

The Promoted payload changes five existing backlog identity modules and the identity reference. No payload path, installer, discovery or host-hook mechanism changes.

Validation: 28 focused identity/home-reader/adoption/correction tests passed; real installed CLI regression passed for both physical roots; six focused payload/installer/release checks passed. Selective formatting, staged lint and post-reconciliation dashboard typecheck passed. The self-installation baseline check passed before metadata changes. Hosted CI remains separately observed through its final result.

Under ADR 0005, unchanged Codex, Cursor and Claude Code installation, discovery and hook mechanisms reuse their existing integration evidence documented in 0.3.82. The changed shared runtime has fresh Git/CLI regression proof. These checks are not fresh native-host acceptance; no native exception is selected.

## 0.3.82 - 2026-11-02

- Make Cucumber proof deliberate: ordinary passing and failing tests leave proof untouched; an explicit project option generates or refreshes compact snapshots for executed scenarios. Explicit unsuccessful scenarios clear earlier success while unexecuted scenarios retain theirs. Existing Cucumber.js and Cypress Messages producers follow the same contract.
- Each proof-bearing Intent location declares a project-owned `proofGeneration` command or skill. The dashboard displays that instruction without executing it, describes published proof as a historical snapshot, and keeps existing proof readable when generation configuration is missing or invalid.
- Intent reads last successful scenario proof, including retry counts, observation times and source versions, without reviving older passes behind legacy failures. Location and folder summaries report partial reads honestly; Intent and Optimization Candidates remain distinct reading modes with preserved selection.
- Test Optimization Candidates retain findings and their dispositions without a latest-pass summary. Stabilize delayed owned-call launch tests and reduce unused space above the Intent workspace.

The Promoted payload changes `dough-test-optimization/SKILL.md`, `references/candidate-record.md` and `references/cucumber-proof.md`. No payload paths, installer or host-discovery mechanisms change. Dashboard code and tests remain source functionality. This release supplies the contract; project-owned producer migrations and their generation commands are separate work requested during rollout.

Validation: 60 Intent tests in 26 files passed; after a schema filename correction, typecheck and the 10 generation browser/boundary tests passed. The independent refactor review and representative guidance walkthrough passed. Six focused installer/release checks passed, covering all-tool installation, verified no-write updates, self-installation baseline, release finalization, project-settings preservation and guidance payload. The release self-installation check passed before metadata changes. Hosted CI is observed separately; these local results do not claim a future CI verdict.

Under ADR 0005, unchanged Codex, Cursor and Claude Code installation, discovery and host-hook mechanisms reuse their existing integration evidence. The conventional guidance change uses its representative behavior review; deterministic checks are not fresh native-host acceptance. No native exception is claimed.

## 0.3.81 - 2026-11-02

- Clarify Cucumber proof adoption in TypeScript projects: plugins load through native `import()` before support-code loaders, must load silently, and record only features under the Gherkin locations declaring their proof directory.
- Dashboard Intent opens the Test Optimization Candidates record as its default view, groups Pending and Accepted entries, follows recorded file and test-case locations, and reports absent, unreadable, empty and mismatched published records truthfully.
- Keep Purpose and Proof attached to the selected file while reads finish, preserve selection when startup detail arrives at the same revision, and recover feature-blob information from listings remembered before a dashboard upgrade so matching proof says "This file version".
- Cancel superseded branch and pull-request CI runs. Stabilize browser journeys around launch completion, project switching and candidates reads, and isolate a managed-delivery test from an ambient Cursor session.

The Promoted installation payload changes only `dough-test-optimization/references/cucumber-proof.md`; no payload paths are added or removed. The execution-test isolation change is source-only. Dashboard code, CI, tests, planning and maintainer records remain source functionality; undeclared guidance remains Proposed. This rollout updates guidance and does not adopt a proof recorder in any project.

Validation: all 16 focused release checks and the release self-installation check passed, covering payload declarations, both native roots, host-hook registration, comparison, latest-release pinning, ordinary refusal and no-write behavior, replacement failures, retired paths, force recovery and release finalization. The representative behavior review follows a TypeScript Cucumber project from the reference to a silently loaded plugin and location-scoped proof; the completed Pygardon adoption recorded identical output and exit with and without the recorder, no dry-run writes, and published proof read by Intent. Dashboard corrections retain their owning regression and production observations. Hosted CI passed source revision `a47f4814edb00038ef77d45e001cae1db9255cb6` (run `41361621376`); subsequent pre-release changes are planning and maintainer records, and this is reused evidence rather than a claim about the release commit's future CI.

Under ADR 0005, unchanged Codex, Cursor and Claude Code discovery, installation and host-hook mechanisms reuse their existing integration evidence. The conventional reference clarification uses its representative authoring review and completed adoption evidence. These are reviewed, reused and deterministic checks, not fresh native-host acceptance. No new native exception is claimed; outstanding native requirements retain their owners.

## 0.3.80 - 2026-11-01

- Add a Cucumber proof reference to test optimization: a Cucumber.js project records each ordinary run's latest observed scenario result, outcome, commit and feature-file version as committed, uniquely named proof through a plugin recorder that leaves output and exit unchanged, survives parallel, retried and interrupted runs, merges without conflict across worktrees, and consolidates without changing what readers see. Test optimization keeps that recorder in every Cucumber profile an experiment changes.
- Carry the project's failing-test policy by link or verbatim into every delegation. Attributing a failure as pre-existing explains its cause but no longer removes it from required proof or repair; a failure on an execution's registered revision is its own.
- Accept a repair, including a CI repair, on the diagnosed cause's whole affected behavior and journey, not the failed line. Removing or loosening the only distinguishing assertion leaves its promise unproved. Retrospectives recheck the affected conclusions on the repaired candidate and amend changed product advice.
- The GitHub CI diagnostic lists every failed job's named failures and reports an incomplete inventory with its gaps; a gap is unknown evidence, never passing or infrastructure. CI completion requires every delivered actionable failure to be repaired, proved infrastructure, owned by a reported active owner or explicitly excepted.
- Add a story-obligations `record` operation that settles a source-review commitment's slice, observation or disposing obligation with escaped cells and stale-digest refusal.
- Start the next GitHub request owner when one ends before its welcome, removing a local-connection race.
- Dashboard source adds Cucumber proof beside each Intent scenario (latest committed observation, with undeclared, unobserved and unreadable proof told apart), configured code test sources and exclusive location groups in Intent, a phone terminal key toolbar, composer and visual-viewport fit, a base-CI confirmation before starting on a failed target with the completed CI ancestor shown beside a running base, session counts and host CPU/free disk beside the Sessions title, and a highlighted selected story card. CI flake repairs cover the host-status journey's last answer and Git identity for base CI history fixtures.

The Promoted installation payload updates execution, retrospective, refinement and test-optimization guidance and the CI diagnostic, request-owner and story-obligations runtime, and adds `dough-test-optimization/references/cucumber-proof.md`, `dough-execute-plan/scripts/story-obligation-source-review-record.mjs`, `dough-execute-plan/scripts/story-obligation-source-review-write.mjs` and `dough-execute-plan/scripts/story-obligations-cli.mjs`. No payload paths are removed. Open Dough ships no Cucumber recorder; projects implement it from the reference. Dashboard code, tests, planning and maintainer records remain source functionality; undeclared guidance remains Proposed. Adopting the Cucumber proof reference in a project is separate work and is not performed by this release or its rollout.

Validation: the Cucumber proof reference's representative behavior-review walk, in a scratch Cucumber.js 13.2.1 project configured only from the reference text, covered focused, tagged, failing, parallel-with-retry, interrupted, multi-worktree, consolidation, dry-run and unwritable-directory runs, and the dashboard proof parser read the expected latest rows before and after consolidation; the walk's corrections are in the released text. The request-owner repair's regression failed 5/5 without the fix and passed repeatedly with it; the other runtime changes carry their owning unit regressions. All 16 focused release check files and the release self-installation check passed, covering payload declaration links and additions, both native roots, payload comparison, host hooks, latest-release pinning, ordinary refusal/no-write behavior, replacement failures, retired paths, force recovery and release finalization. Hosted CI passed exactly release source revision `465878477a3faf1a230166efd94953e0b22e84b5` (run `41326586719`).

Under ADR 0005, unchanged Codex, Cursor and Claude Code discovery, installation, hook registration and host ownership mechanisms reuse their existing integration evidence. Conventional guidance changes use their representative authoring reviews, and shared runtime changes use their real regression proof. These are reused and deterministic checks, not fresh native-host acceptance. No new native exception is claimed; outstanding native requirements retain their owners.

## 0.3.79 - 2026-10-31

- Clear unchanged published admission drafts from the originating checkout after remote acceptance, then attempt normal refresh. Preserve unrelated files, sibling story edits, staged content, and subsequent content, mode, and separator edits through ordinary, repeated, and resumed admission.
- Release both preparation and execution assignments when completing a story, while crediting only its execution agent in the done record. Preserve held preparation drafts when their story has already left the queue.
- Use Product intent consistently in planning and review guidance, and keep executable proof tied to the source promises it protects.
- Dashboard source adds terminal dictation with reconnect-safe insertion, expandable diff context, Development perspective naming, and continued Cursor work after a missing terminal helper. Retained test-family simplifications preserve their surviving journeys and measurement limitations; no general speedup is claimed.

The Promoted installation payload updates existing execution, backlog, preparation, planning, retrospective, manual-testing, and wrap-up guidance/runtime files. No payload paths are added or removed. Dashboard code, tests, measurements, planning, and maintainer records remain source functionality; undeclared guidance remains Proposed. SEED-197's active optimization and separate fixture repair stay with their current owner; this release imports no work from that branch.

Validation: the admission repair's representative review and six focused startup/recovery suites cover clean refresh, unrelated and sibling preservation, staged and later edits, refusal, continuation, and recovery. A Codex source-recovery invocation cleared the real leftover draft and left the default checkout clean. Existing assignment-completion and preparation-release regressions supply the other runtime changes' proof. All 15 focused release checks and the release self-installation check passed, covering declared payloads, both native roots, host hooks, byte comparison, latest-release pinning, ordinary refusal/no-write behavior, replacement failures, retired paths, force recovery, and release finalization.

Under ADR 0005, unchanged Codex, Cursor, and Claude Code discovery, installation, hook registration, and host ownership mechanisms reuse their existing integration evidence. Shared runtime behavior uses its real Git/CLI regression proof; conventional guidance uses its representative authoring review. These are reused and deterministic checks, not fresh native-host acceptance. No new native exception is claimed; outstanding native requirements retain their owners.

CI limitation: source revision `ee5badf2d0c0ffcc3322e8202471b87be78eac3f` has a failed hosted CI run (`41182720097`); this release does not claim a green hosted result. Terry explicitly authorized landing the admission repair despite unrelated CI failures on 2026-10-31. SEED-197's fixture repair remains with its current owner.

## 0.3.78 - 2026-10-30

- Keep test optimization findings in one project candidate record, with a latest-pass summary, pending candidates, accepted necessary costs, applied profile-only exclusions, and transferred obligations. Preserve decisions across later passes and story cleanup; acceptance alone excludes no tests.
- Recover a completed story's execution agent from a unique published claim when its completion record omits the agent. Show resolved integration files as mixed work while retaining refusals for shallow, ambiguous, or unsafe attribution.
- Recognize Claude Code's titled composer when privately attaching to rename a completed dashboard session, while retaining readiness checks for the cursor, prompt, and composer rules.
- Document the dashboard's current product intent and its Developer, Story, and Agent perspectives, including session, assignment, review, and completion behavior.

The Promoted installation payload updates test-optimization and story-wrap-up guidance and adds `dough-test-optimization/references/candidate-record.md`. No payload paths are removed. This release and its rollout do not inspect, migrate, or rewrite existing project findings. Dashboard code, documentation, tests, planning work, and maintainer records remain source functionality; guidance outside the installer declaration remains Proposed. Active CI-budget, touch-viewport, assignment-cleanup, product-intent vocabulary, and diff-context work is outside this release's completed changes.

Validation: the owning guidance story's representative behavior reviews cover record creation, later-pass preservation, each resolution disposition, missing/empty/unreadable handling, and transfer through cleanup. All 15 focused release checks passed, covering payload links and additions, both native roots, payload comparison, host hooks, latest-release pinning, ordinary-update refusal and no-write behavior, retired-file removal, replacement failure, force recovery, self-installation, and finalization. Release self-installation, full lint, and dashboard typecheck passed. Hosted CI passed integrated source revision `84d56f780c877629c649e6937dedfe9d64b30834` (run `41011219616`), including the dashboard checks; subsequent source changes through `e4ff5febd4d7a3c98522430ed8f6424ba61a8689` affect planning records only.

Under ADR 0005, unchanged Codex, Cursor, and Claude Code discovery, installation, hook registration, and host ownership mechanisms reuse their existing integration evidence. The conventional guidance change uses its representative authoring review and deterministic new-payload/update proof. Dashboard corrections use their owning boundary checks and integrated CI; the Claude composer case also retains its observed native screen as the regression input. These are reused and deterministic checks, not fresh native-host acceptance. No new native exception is claimed; earlier outstanding requirements retain their owners and remain pending.

## 0.3.77 - 2026-10-30

- Keep backlog and done-catalog merge drivers usable after the registering worktree is retired. Resolve installed drivers in the checkout performing the merge, quote executable and file paths, and retain explicit external runtime locations.
- Read completed-story review trees even when a successful merge driver prints before Git's tree ID, while preserving conflict attribution and interruption handling.
- Keep an idle Cursor follow-up Working while its own conversation has fresh pending CI. Read mailbox ownership and revision facts without starting or changing an observer.
- Hide repeated host and model facts on assigned story cards while keeping model details available, and keep Board Column fit clear of overlay scrollbars.
- Reduce redundant production-policy builds and move detailed retained-retry and non-owner change-wait variants to boundary tests while preserving integrated journeys. Observe the configured change-wait bound with the production default unchanged.

The Promoted installation payload updates the shared merge-driver registration runtime only. No payload paths are added or removed. Dashboard changes, test fixtures, performance measurements, completed investigations and maintainer records remain source functionality; guidance outside the installer declaration remains Proposed. The consumer-handoff trial rejected its compact candidate, so it contributes no payload change. Further touch-viewport optimization remains separate active work and is outside this release.

Validation: the owning repair's representative behavior review and real linked-worktree Git regression verify both drivers after retirement, including paths containing spaces and apostrophes. All 16 focused release/driver check files passed, covering declared payload links, both native roots, payload comparison, hooks, update refusal and no-write behavior, retired payload removal, pinning, and finalization. Release self-installation, full lint and dashboard typecheck passed. Hosted CI passed integrated source revision `d7ba2328b061efb569b1a5cc0035a2e820de5e84` (run `40985525496`), including dashboard browser checks; subsequent commits through release source `bf6a6c6581bc9d9fc9c677376b8b9ddd166b65a3` change planning and maintainer records only. Recorded local suite measurements retain their load and coverage limitations; no general suite-speed guarantee is claimed.

Under ADR 0005, unchanged Codex, Cursor and Claude Code discovery, installation, hook registration and host ownership mechanisms reuse their existing integration evidence. The merge-driver correction uses shared Git behavior with real installed-runtime/linked-worktree proof; dashboard corrections use their owning boundary and browser checks. These are deterministic and reused checks, not fresh native-host acceptance. No new native exception is claimed; earlier outstanding requirements retain their existing owners and remain pending.

## 0.3.76 - 2026-10-29

- Expose a Codex observer's complete identity when it arrives after the initial tool yield. Report `starting` until that receipt is available, deliver one late `CI_OBSERVER_READY` before failure notifications, and retain truthful terminal state, exact ownership and acknowledgment behavior. Use plain pipes for the machine stream.
- Keep dashboard session entries compact across story cards, local sessions and Recently done. Put supporting facts and actions behind a shared disclosure while retaining visible attention cues, navigation, keyboard access and touch controls.

The Promoted installation payload updates the Codex observer-binding reference only. No payload paths are added or removed. Dashboard changes, regression tests and maintainer investigations remain source functionality; guidance outside the installer declaration remains Proposed.

Validation: the owning ODF-376 correction passed 39 focused observer tests, including delayed identity, managed delivery, repair, ownership, acknowledgment and stop behavior. A controlled source-binding run through the actual Codex tool transport exposed late identity before a fake-provider failure, acknowledged sequence 1 and stopped with unread 0. All 15 focused release check files, release self-installation, full lint and dashboard typecheck passed. Hosted CI passed the integrated source revision `b8ad020a2ec8d12b26a5ef6db6ed3308833dc2f5` (run `40824757263`), including dashboard browser checks; the subsequent source commit admits unrelated planning work only.

Under ADR 0005, the affected Codex transport uses the owning fix's native observation above. Unchanged Codex, Cursor and Claude Code discovery, installation, hook registration and host ownership mechanisms reuse their existing integration evidence. The controlled source run is not installed ordinary use or an ODF-376 watch start. No new native exception is claimed; earlier outstanding requirements remain pending. ODF-376 retains its release, adoption and ordinary-use evidence in its finding record.

## 0.3.75 - 2026-10-29

- Distinguish scope limits from required restrictions during refinement. Require independent justification for implicated prerequisites, filters, count limits and suppressed operations, including restrictions inherited from code or tests; leave disputed requirements with the human.
- Resolve an implicit first-trunk landing context only for its intended remote and target, so story-branch increments and resumed publications do not inherit an unrelated trunk obligation.
- Detect incomplete reporting support before native dashboard launch, and offer Update worktree and retry for stale installations while preserving the selected worktree and assignment.
- Keep Cursor reasoning effort visible while choosing a model.
- Reduce dashboard CI setup and observation overhead with earlier serial checks, shared hook costs, batched browser observations and reusable immutable fixture preparation while retaining isolated Git state.

The Promoted installation payload updates two guidance references and four publication runtime files. No payload paths are added or removed. Dashboard and test-performance changes remain source functionality; guidance outside the installer declaration remains Proposed.

Validation: representative guidance behavior reviews and the owning stories' real Git publication and isolated-fixture checks passed. All 15 focused release check files passed, covering payload links and byte comparison, updates, both native roots, host hooks, finalization and publication recovery. Release self-installation, full lint and dashboard typecheck passed. Hosted CI passed source revision `0c911e7c578735723a5f23ebe32c885880ea821b` (run `40816905906`), including dashboard browser checks; the subsequent source commit changes maintainer records only.

Under ADR 0005, unchanged Codex, Cursor and Claude Code discovery, installation, hook registration and host ownership mechanisms reuse their existing integration evidence. The shared publication correction has real Git fixture proof; the scope-limit clarification has a representative three-case authoring review. These are not fresh native acceptance or sustained ordinary-use evidence. No new native exception is claimed; earlier outstanding native requirements remain pending. The scope-limit response remains on the near-term watch list until qualifying use supplies evidence of its effect.

## 0.3.74 - 2026-10-29

- Publish a guarded progress increment when planned hosted or external proof needs its own published revision. Keep the selected slice and receiving obligations unfinished until the observation is accepted, while preserving hooks, exact-candidate publication and recovery.
- Check overdue delegated verification within a bounded observation, distinguish queued, progressing, yielded and inaccessible work, and preserve command ownership and truthful CI coverage.
- Refuse publication when a candidate lists an active story identity that already has a completion record. Preserve first-trunk landing evidence when its explicit context flag is omitted and distinguish final-report evidence after workspace retirement.
- Open Cursor sessions on their terminal, report Cursor's own exit, offer supported reasoning effort, and replace runners whose required terminal helper is missing.
- Keep long-running dashboard sessions responsive with bounded terminal diagnostics, coalesced screen writes, one in-flight Cursor session read, a 16 MiB repository-file cache and settled launch observers. Keep Maximize and Close usable while Done is pending, and retain recoverable late or lost completion reporting.

The Promoted installation payload adds eight execution runtime/support files and updates existing execution guidance and publication helpers. No payload paths are removed. Dashboard and CI-budget changes remain source functionality; guidance outside the installer declaration remains Proposed.

Validation: representative behavior reviews and the owning stories' controlled delegation rehearsal, real Git publication, guarded progress, completion-record refusal, landing and recovery checks passed. All 16 focused release check files passed, including payload links, updates, both native roots, host-hook registration, finalization and native prerequisites. Release self-installation, full lint and dashboard typecheck passed. Hosted CI passed source revision `feb9bc4b1b00005e86ca671f1eee0bc3293e3d42` (run `40711304739`), including dashboard browser checks.

Under ADR 0005, unchanged Codex, Cursor and Claude Code discovery, installation, hook registration and host ownership mechanisms reuse their existing integration evidence. The new shared publication behavior is covered by real Git/command fixtures; the overdue-verification guidance has a representative review and guided controlled rehearsal. These are not fresh native acceptance or sustained ordinary-use evidence. No new native exception is claimed; earlier outstanding native requirements and the ODF-275/ODF-369 ordinary-use observations remain pending.

## 0.3.73 - 2026-10-28

- Keep Story Branch delivery, execution completion and cleanup aligned with human amendments on trunk. Check each selected story or plan, absorb clean changes, stop overlapping or completed-slice conflicts for human judgment, and handle quick stories, plan-homed corrections and repeated amendments without false stops.
- Number source-review commitments and require an owning slice or an explicit disposition before accepting proof. An observation must show the commitment's expected result; plan decisions cannot silently narrow the source promise.
- Visit current consumers after every completed selected story's accepted integration, including consumers added later on trunk. Settle completion against the final consumer publication, preserve accepted integration receipts when a visit refuses input, and keep unresolved decisions and retirement gates explicit.
- Align dashboard Board, Column, Story card, Sessions and Side panel vocabulary and scrolling. Add cross-project Recently done sessions with older-history paging, stable refresh ranges, navigation and narrow-screen focus recovery; keep Cursor sessions Working while their belonging background subagents remain unfinished.
- Balance CI test shares using recorded durations, isolate modeled CI observations from project completion policy, and handle early Git hook rejection without a commit-input crash.

The Promoted installation payload adds eight runtime/support files for source freshness and supplier-consumer visits and updates existing execution, backlog, landing and wrap-up guidance. No payload paths are removed. Dashboard, test-scheduling and maintainer findings changes remain source functionality; guidance outside the installer declaration remains Proposed.

Validation: representative behavior reviews and the owning stories' real Git, installed CLI, source-review, amendment, consumer-visit, receipt-recovery and retirement checks passed. Hosted CI passed the complete source revision `ce2728ba386cc5ab25a58e9cd870b3a463aae95b` (run `40611771683`), including dashboard browser shards. Release self-installation, lint, dashboard typecheck, native prerequisites and focused payload, link, host-hook and finalization checks passed.

Under ADR 0005, unchanged Codex, Cursor and Claude Code discovery, launch and host ownership mechanisms reuse their existing integration evidence. Recovered owning-story native observations cover source drift on Codex and Claude Code, the explicitly amended Cursor follow-through limit, and story amendments on all three tools, plus a Claude Code conflict. These are reused observations, not fresh native acceptance in this release run. Plan-only amendments, unrelated trunk advances and Codex/Cursor conflicts remain covered by the owning command/controlled proof rather than a native run. The quick-story and repeated-amendment corrections retain the same boundary and result shapes; consumer visits have representative behavior review and real installed-CLI/Git proof. No new native exception is claimed; earlier outstanding native requirements remain pending.

## 0.3.72 - 2026-10-25

- Preserve a recoverable pending completion when a containing revision has a current automatic retry or running attempt, even when queue metadata is absent. Keep the accepted revision's own state and the original completion deadline.
- Require fresh, current attempt identity, matching target/check/context and locally proved ancestry for pending progress. Withdraw unavailable, stale, ambiguous or superseded evidence; pending never supplies a success verdict.
- Preserve successful descendants' verification priority and all required-job checks while bounding pending-attempt reads.

The Promoted payload updates the shared observer runtime and its custom CI queue manual. Payload membership and host-specific launch, discovery, notification and ownership mechanisms are unchanged; no payload paths are added or removed. Source-only planning and findings maintenance is not an additional runtime change.

Validation: the reported retry-history journey failed before repair and passed afterward. Focused observer, completion, recovery, original-cap, rejection, verification-bound and downstream closure tests passed, followed by independent refactoring and affected-proof reruns. Hosted CI passed the exact source revision abc9d650f8e016ef7d7fe224910b52fa8c667784 (run 40183901327), and the implementation branch passed run 40183411425. The release self-installation and native prerequisite checks passed.

Codex, Cursor and Claude Code retain the shared integration mechanisms validated for 0.3.71; that evidence is reused under ADR 0005. This shared runtime correction is covered by the real command-adapter/worker/Git completion and existing host-consumer tests. No fresh native-host acceptance or new exception is claimed. Earlier outstanding native requirements keep their existing owners and remain pending.

## 0.3.71 - 2026-10-25

- Accept authoritative custom CI queue facts separately from attempts and verdicts. Match target, check, context and locally proved ancestry for coalesced work, withdraw failed or empty observations, and expire stale progress after two minutes.
- Return a durable pending receipt and exact recovery command when legitimate queued, running or retrying work outlasts the ten-minute foreground wait. Preserve the original sixty-minute completion deadline across resumes, concurrent callers, interruptions and coalescing.
- Keep pending and expired completion from authorizing wrap-up continuation or worktree retirement. Preserve exact failures, unread actionable events and worker-loss explanations; a later green result cannot reopen an expired handoff.

The Promoted installation payload adds three runtime modules and the custom CI queue manual, and updates the shared completion guidance and its lifecycle consumers. No payload paths are removed. Dashboard test synchronization and maintained assessment research remain source-only changes; Proposed guidance outside the installer declaration remains outside the released payload.

Validation: representative behavior review and the owning story's real adapter, Git, worker, interruption, recovery and retirement-gate tests passed. Both native roots passed installation, byte comparison and runtime import-closure checks. Local release self-installation, lint and dashboard typecheck passed. Hosted CI passed the complete source revision `42c2593eedb840189ef536c775c187f1f7d1415f` (run `40138824776`), and the queue-completion implementation passed branch run `40110814372`.

Shared Codex, Cursor and Claude Code discovery, hook activation and host ownership mechanisms are unchanged; their existing integration evidence is reused under ADR 0005. Queue interpretation and completion receipts use the same shared runtime on every host, with the affected host and background callers covered by the owning story's deterministic tests. No fresh native-host acceptance or new exception is claimed. Earlier outstanding native requirements retain their existing owners and remain pending.

## 0.3.70 - 2026-10-23

- Select the native GitHub Actions workflow with `ciWorkflow` in `.planning/open-dough.json`, including outside a development shell. Keep the environment override and `ci.yml` default; use the same startup selection for observation, diagnostics and completion evidence.
- Allocate new story identities from active work, completed records and published history, and refuse new claims on completed identities.
- Keep completed sessions out of startup recovery and distinguish a missing Cursor workspace from a missing executable.
- Keep dashboard session fixtures within real server retention while preserving their relative clocks.

The Promoted installation payload adds the shared CI configuration reader and three story-identity evidence modules, and updates existing CI, backlog and story-creation guidance. No payload paths are removed. Dashboard changes remain source functionality.

Validation includes representative behavior review, focused configuration/observation/diagnostic/installer checks, the six-test dashboard retention repair proof, hook-owned lint and dashboard typecheck, and the release self-installation check. Shared Codex, Cursor and Claude Code discovery, launch and notification mechanisms are unchanged; their integration evidence is reused under ADR 0005. The identity-allocation guidance received its owning story's representative fresh-agent exercise. No fresh native-host acceptance or new exception is claimed. Earlier outstanding native requirements retain their existing owners and remain pending.

Hosted CI passed source revision `9d46b663b855d22ff6ca1b6ecf4985aac2462dbe` (run `39952742922`), including all dashboard browser shards. The preceding source repair also passed run `39951864467`.

## 0.3.69 - 2026-10-23

- Trace changed behavior across the whole checkout with a generated consumer record, including retired literals, changed identifiers and import paths; require a proof disposition for every located consumer before accepting execution or refactoring work.
- Read execution guidance at its applicable boundary in bounded tool results, including the passages that each boundary requires.
- Make guarded fresh delivery mark only its selected slice done, refuse missing or ambiguous slice status and unrelated newly completed slices, and allow the same request to resume after a failed attempt.
- Resolve full and unique abbreviated publication-base commit IDs consistently, and refuse unknown, ambiguous, non-commit or ref-name inputs before publication.
- Plan developer-operated native observations with their question, rounds and required human steps together; reuse answered observations while their path remains applicable and reopen only changed questions.
- Correct dashboard feedback-maintenance completion and interruption status. Skip shared feedback collection for projects with process retrospective disabled, and connect relevant collected evidence to open response-observation requests without claiming effectiveness from replay evidence alone.

The Promoted installation payload adds five runtime modules: consumer-trace.mjs, consumer-trace-record.mjs, consumer-trace-terms.mjs, selected-slice-status.mjs and product-backlog-plan-completion.mjs. It updates existing execution, refactoring, manual-testing, planning and executable-proof guidance and delivery/backlog helpers. No payload paths are removed. Proposed guidance outside the installer declaration remains outside the released payload. Dashboard and internal feedback-maintenance changes remain source functionality.

Validation: representative source behavior review and release self-installation check passed. Hosted CI passed source revision e3ad3ed35c226b78ea7ccf7df5b32da289dee89b (run 39869857920). All 22 focused deterministic check files, local lint and dashboard typecheck passed. This is source and deterministic validation; no fresh native acceptance is claimed.

Terry explicitly approved an ADR 0005 exception on 2026-10-23 to publish and roll out 0.3.69 with native acceptance pending. No fresh native acceptance is claimed. Outstanding acceptance remains pending on Codex, Cursor and Claude Code for consumer-trace handoff and acceptance, bounded execution-boundary reads, retry-safe guarded delivery, publication-base handling, and developer-operated observation planning/reuse. Earlier outstanding native requirements retain their existing owners and remain open. This release does not close those requirements.

## 0.3.68 - 2026-10-22

- Decide before long, repeated or resource-intensive proof using attributable evidence about the machine that will run it, including competing owned work in other worktrees, and carry that decision through delegation, CI pauses, CI repair and wrap-up.
- Preserve explicit human work ownership during CI pauses, and retain deferred required observation with its owner and next condition.
- Correct a consumer's supplier agreement after supplier cleanup only through an explicit, evidenced `--correct-agreement` judgment on the same supplier home, retaining prior resolution evidence and leaving consumer readiness, scope and execution authority unchanged.
- Let the production dashboard start one combined feedback maintenance cycle on its published due date under a machine-local standing authorization turned on in System settings, and show when that maintenance is still due in every serving mode.
- Keep new Cursor work off stale or unproved runners, keep sessions held by a replaced runner resumable across restarts, stop a runner that outlives the home that started it, read a running Cursor session as working when its stop hint shares the composer line, and remove the orphaned start-if-absent runner port helper. Name the observed Open Dough browser Automation entry for branded alert clicks.

The Promoted installation payload updates existing execution, refactoring, backlog-dependency and executable-proof guidance and the backlog dependency-resolution scripts; no payload paths are added or removed. Proposed guidance outside the installer declaration remains outside the released payload. Dashboard, Cursor runner, feedback-maintenance scheduling and internal maintainer skills remain source functionality.

Validation: release self-installation, lint and dashboard typecheck passed locally on source revision 0f500a5f3927f6efef8e0c16e82cc5fdda83fc01. The full credential-free deterministic suite passed on predecessor 7a17013d in its story worktree; the only later change is a watch-list planning record. Hosted CI passed earlier source revision c10c27f0; hosted CI for 0f500a5f was still in progress at release. This is earlier hosted CI, not fresh native acceptance.

Terry explicitly approved an ADR 0005 exception on 2026-10-22 to publish and roll out 0.3.68 with native acceptance pending. No fresh native acceptance is claimed. Outstanding acceptance remains pending on Codex, Cursor and Claude Code for the Promoted payload changes since 0.3.67: expensive-proof decisions across execution, delegation, CI pause/repair and wrap-up; human work ownership during CI pauses; and explicit consumer agreement correction after supplier cleanup. Earlier outstanding native requirements remain with their owning work. This release does not close those requirements.

## 0.3.67 - 2026-10-21

- Finish settled preparation, retrospective, landing and story closure quietly, while preserving actionable attention, requested details, durable records and dashboard receipts. Continue successfully completed planned execution into Story Wrap Up in the same session when existing authority settles the remaining choices.
- Gate fresh execution commits, publication and observation on successful local prerequisites and commit hooks, preserving staged work and resumable already-published candidates on failure.
- Review original story commitments independently of plans and implementation returns, retain independently discovered gaps, schedule proof after refactoring, and inspect checkout and remote state before recovering interrupted delegated work.
- Improve Cursor session attention and retained reports, runner-confirmed stopping, local Done acknowledgment, model-scoped launch/continuation, and retry of an exited unconfirmed start. Explain scoped terminal-open refusals and prevent replacement writers after unconfirmed stops.
- Apply the Open Dough identity to dashboard shells, browser icons and the macOS notification sender. Limit automatic formatting to changed files, retaining an explicit whole-tree option.

The Promoted installation payload adds guarded fresh-execution support and updates existing lifecycle guidance. Proposed guidance outside the installer declaration remains outside the released payload. Dashboard and repository-tooling changes remain source functionality.

Validation: representative source-level behavior review completed. Release self-installation, lint and dashboard typecheck passed locally. All 401 credential-free deterministic checks passed locally. Hosted CI passed source revision b09c5fcd60d7a933db363454d316ea4d1e0f6b4a; the subsequent current source changes are planning records. This is earlier hosted CI, not fresh native acceptance.

Terry explicitly approved an ADR 0005 exception on 2026-10-21 to publish and roll out 0.3.67 with native acceptance pending. No fresh native acceptance is claimed. Outstanding acceptance remains pending for quiet completion/reporting and planned continuation into wrap-up on Codex, Cursor and Claude Code; guarded local preparation, commit and publication on all three hosts; and affected Cursor session behavior, including stopping and model-scoped continuation. Cursor runner/machine restart resumability remains active work, and branded-alert Automation consent identification remains a queued correction. This release does not close those requirements.

## 0.3.66 - 2026-10-20

- Refresh inherited CI coverage on every observation and select the nearest applicable ancestor across current runs and retained history, including a nearer failure that replaces an older success.
- Withdraw inherited successful completion when its supporting evidence disappears, while preserving exact-candidate precedence and the provider's real run and attempt identities.
- Cover inherited-basis transitions and ended-observer selection of stored verdicts with regression tests.

Source revision `27a67521159eec5dbb63d6af63a0205596c3b0f8` passed the full hosted CI workflow, including all dashboard browser shards. The 33 focused CI test files, six focused coverage/completion/selection files after the fixture correction, lint, dashboard typecheck, and release self-installation check passed locally.

The patch changes shared CI observation logic. Installation, discovery, and host notification mechanisms are unchanged; their existing Codex, Cursor, and Claude Code integration evidence is reused under ADR 0005. No fresh native-host acceptance or new exception is claimed; earlier outstanding native requirements remain with their owning work.

## 0.3.65 - 2026-10-20

- Add `dough-triage-project-findings` to the released payload: separate project and shared responsibility, preserve finding lineage through adoption, observation, retirement and recurrence, select up to three supported improvements, and publish the owned maintenance result through Dough Land.
- Keep prerequisite conditions limited to delivered supplier outcomes, and trace removed or changed references through consumers before accepting implementation or refactoring proof.
- Open dashboard story references in their project and stage, reveal older completed stories when needed, and preserve focus, cancellation and recovery through interrupted navigation.
- Open macOS story notifications in an existing browser tab, preserve input-alert continuity across observation gaps, keep review alerts stable, and bound concurrent Codex status reads.
- Retain execution terminals until published story closure, drain accepted starts before dashboard replacement, and bundle dashboard test servers and the Cursor runner once per suite run.
- Add internal shared-feedback collection and combined project/shared maintenance workflows with partial-delivery recovery and unchanged-rerun checks. These maintainer skills are outside the installed payload.

The changed guidance received representative behavior review. The new project-findings skill has accepted native Codex, Cursor and Claude Code evidence; notification navigation has accepted Safari and Chrome observations. Other conventional guidance changes reuse unchanged integration mechanisms under ADR 0005. These are recovered owning-story judgments, not fresh native acceptance in this release run. Earlier outstanding native requirements remain pending; no new exception is claimed.

The exact source revision `0129681bb66b3bbe9deaf0b675add07fb205b5d0` passed the full hosted CI workflow, including all twelve dashboard browser shards. The full local credential-free deterministic suite, lint, dashboard typecheck, and release self-installation check passed.

## 0.3.64 - 2026-10-19

- Derive dashboard start eligibility from the recorded assessment and current dependencies, show the same blockers on Backlog and Taken cards, and refuse execution starts with all applicable reasons. Keep dependency resolutions out of the readiness basis and reassess reasons spent when a supplier completes.
- Refuse ordinary landing of unfinished execution before committing; offer an explicit retained increment that preserves its workspace, branches, assignment, plan, and session. Preserve already-published history, recheck ownership on each fetched target, and keep publication separate from completion and retirement.
- Review completed stories from published history after local workspaces are retired or ambiguous, and show completed retired refinements as completed sessions.
- Move dashboard service boundaries into a dedicated test tier, share production watchers and launch fixtures, stop run-owned processes, await launch prerequisites, and bound asynchronous test work. The separate once-per-run server-bundle CI improvement remains in progress.
- Clarify optional integrated-state CI job declarations. Add an internal maintainer workflow for publishing a release and updating production-dashboard projects; it is outside the installed payload.

The changed skills received representative behavior reviews in their owning stories. Existing Codex, Cursor, and Claude Code integration mechanisms are unchanged; their shared integration evidence is reused under ADR 0005. No fresh native-host acceptance or new exception is claimed. Earlier outstanding native requirements remain pending with their owning work.

The exact source revision passed the full hosted CI workflow, including all dashboard browser shards. Local lint, formatting, dashboard typecheck, and the release self-installation check passed.

The full local deterministic suite reported two existing CI-observer test races: reading the fixture's in-flight JSON-lines journal, and starting observation before revision registration so an unrelated failure correctly retains the observer. Both test files passed in a focused run, and a controlled diagnostic confirmed the retention behavior. These test limitations remain unresolved; the full local run is not reported as passing.

## 0.3.63 - 2026-10-16

- Add optional exact-commit CI validation reuse for GitHub Actions and custom providers, with shared eligibility rules, runnable adoption examples, and distinct source-validation and target-attempt evidence.
- Add opt-in integrated-state completion: a successful current CI attempt for a later snapshot on the same target can complete an earlier published revision it contains. Preserve the accepted revision's own outcome and report which snapshot was validated.
- Carry integrated-state evidence through execution, background handoff, landing, and wrap-up. Handle ignored-only revisions whose applicable CI attempt was replaced, fetch missing ancestry only for eligible successful candidates, and stop candidate fetches with observation.
- Report cancelled background waits accurately and publish complete waiter claims atomically.

The source revision passed the full CI workflow. Release finalization, declared payload, and installed execution update checks passed, together with the release self-installation check.

Terry explicitly authorized skipping native acceptance for this patch release on 2026-10-16, an exception to ADR 0005's release gate. No fresh native acceptance is claimed; outstanding native requirements and the separate Donut coalesced-CI adoption story remain pending.

## 0.3.62 - 2026-10-14

- Recover retained custom CI attempts for explicitly registered revisions and applicable ignored-only ancestors without surfacing unrelated historical failures.
- Prefer a later timestamped attempt over an older result for the same revision, preserving real failure, pending and incomplete outcomes and opaque provider identities.

Focused observer, completion, notification, publication, payload installation and update checks passed, along with independent review and the release self-installation check. Host notification mechanisms are unchanged; no new native-host acceptance is claimed, and earlier outstanding native requirements remain with their owning work.

## 0.3.61 - 2026-10-14

- Treat an Established session's isolated-workspace block as the caller's creation fact when retiring a landed one-shot result, even when the workflow's later start reports `created: false`; link both retirement entry points to that rule while preserving containment and other-work ownership checks.
- Add bounded background CI handoff for live Claude Code sessions, with managed hook registration and recoverable observation state.
- Diagnose local GitHub request-owner failures at readers, recover owners that stop answering greetings, and preserve partial CI evidence and directed waits when acquiring failed-job logs.
- Trace changed effects through indirect consumers before accepting proof, check reported gap closure against the paths the story guides, and keep verification evidence with its owner.
- Keep the dashboard's direction disclosure readable after starting a session on a phone.

Terry authorized release on 2026-10-14 and delegated the version choice. This release supplies the installed payload needed for the retirement correction's Claude Code and Cursor native re-observations; those checks remain pending at release and are not reported as passing. Earlier outstanding native acceptance requirements remain pending unless separately established by their owning work.

The retirement correction's focused guidance and consumer checks, full credential-free deterministic suite, independent refactor review, formatting, commit-hook checks, and release self-installation check passed locally. Native observation and story closure follow this release.

## 0.3.60 - 2026-10-12

- Give Start session an isolated workspace or a confirmed default checkout and a choice to retain results for review or land verified results automatically; carry that workspace and landing intent through later workflow invocations, and keep failed starts resumable in their original workspace.
- Keep slow startups running beyond their warning threshold, show their phase, elapsed time, workspace, and branch across dashboard reloads and servers, and continue interrupted starts from retained launch evidence without duplicating established sessions.
- Review worktrees found through local Git only while their published story assignment matches, explain ambiguous matches, and show a Trunk Mode story's own published changes and review baseline while flagging files also changed by intervening trunk work.
- Share GitHub request admission, outstanding answers, concurrency limits, and directed rate-limit waits across dashboard processes and CI observers through one machine owner per API host and login; preserve those limits through owner replacement and use admitted API requests for CI evidence.
- Preserve resolved and uncommitted integration merges through failed or interrupted landing attempts, recover unpublished preparation starts without losing foreign edits, and require a successful CI receipt with confirmed observer shutdown before retiring completed execution worktrees.
- Declare the shared GitHub request runtime and established-session guidance in the released payload, and keep installer request parsing, payload validation, copying, and host-hook registration behind their shared helpers.

Native acceptance was explicitly skipped for `0.3.60` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included work is retained; native acceptance for the changed unattached-session workflow, startup warning and recovery, Trunk Mode review, shared GitHub request ownership, preparation recovery, integration retention, and execution cleanup behavior, together with previously pending requirements, remains pending and is not reported as passing.

The full credential-free deterministic suite, lint, dashboard typecheck, and self-installation check passed locally. The dashboard browser suite exposed a startup-phase display failure: a timed-out Claude Code launch stayed on “Preparing execution…” until reconciliation instead of showing “Starting execution in Claude Code…”. This browser failure is unresolved and is not reported as passing. The browser run also reported conflicting `NO_COLOR` and `FORCE_COLOR` warnings from passing checks, which its quiet-output policy treats as failures. The maintainer authorized publication with the browser failure documented.

Background CI failure delivery into an unattached native session remains unfinished and is not included as a delivered capability. Follow-up work for request-owner diagnostics and native session observation remains active.

## 0.3.59 - 2026-10-11

- Continue ready story refinement into slice planning in the same session and workspace, land completed preparation by default, and offer `--refine-only` and `--retain` to stop at refinement or retain a draft for review.
- Land uncommitted preparation before an authorized execution starts, reuse its workspace and branch for the execution, and keep the preparation assignment and recovery path coherent through publication and handoff.
- Recover CI observation through the coordinator that owns it, reach retained mailboxes after worktree retirement, name a concrete recovery step for each coverage gap, and prefer a live observer for final closure while settling ended observers only from recorded CI verdicts.
- Review landed Story Branch runs from the exact captured trunk base and accepted revision after their workspace and branches are retired, including hand-resolved conflicted integrations; preserve the original comparison when later dependency work is published.
- Let All changes include or exclude uncommitted Story Branch changes and keep that choice through Refresh and comparison switches.
- Wait for sessions belonging to newly added projects before showing Recently done, expose authenticated-read timing in `Server-Timing`, and stabilize dashboard browser journeys with waits for actual answers, one-time fixture startup, and twelve measured CI shares.

Native acceptance was explicitly skipped for `0.3.59` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included work is retained; native acceptance for the changed preparation journey, execution handoff, CI observer recovery and closure, landed Story Branch review, uncommitted-change review, and dashboard loading and test behavior, together with previously pending requirements, remains pending and is not reported as passing. The full credential-free deterministic suite, lint, dashboard typecheck, and self-installation check passed locally; all twelve dashboard browser shards passed in CI on the included code and payload revision.

Known follow-ups remain queued for preserving a hand-resolved integration through failed or early reruns, and for deciding and testing worktree retirement when a live closure observer provides no CI verdict.

## 0.3.58 - 2026-10-10

- Keep dashboard cards and keyboard focus steady during refreshes, show basic story facts before expensive validation, size paged columns to their visible content, and open Near-future direction across the full project actions row.
- Load the latest ten Recently done entries first, reveal older entries on request, preserve the chosen range through refreshes, and publish a rebuildable completion catalog that stays current through backlog merges, rebases, and cherry-picks.
- Review individual story commits, contiguous ranges, and uncommitted snapshots; retain refreshed comparison choices; and review completed one-shot changes from captured landing evidence after their original workspace is retired.
- Reduce repeated GitHub reads across tabs and dashboard processes with bounded retained answers and path-aware reuse, limit concurrent requests, honor directed rate-limit waits, and recover temporary failures without discarding facts already shown.
- Recover unfinished Cursor sessions after dashboard restarts, replace chats that Cursor can no longer load, settle pasted instructions only after submission completes, and bound Start and Recover waits with recoverable timeout results.
- Put Running Cursor sessions in a collapsible Sessions sidebar section with independent scrolling, mouse and keyboard resizing, and a saved preferred split; launch Claude Code, Codex, and Cursor in the developer's shell environment.
- Preserve terminal choices made during startup, finish sessions that retire their own checkout, rename completed Claude Code sessions through a private idle attachment, remove exited Claude jobs, and retain actionable causes when completion cleanup needs retrying.
- Keep execution deliveries and closure on the coordinator's retained CI observer, recover interrupted registration through its original owner, preserve accepted comparisons through publication and resume, and stop stalled managed Git transports with recoverable results.
- Require result-bearing observations for planning premises and keep reported story gaps assigned through receiving slices, dependent slices, and completion, with explicit story-backed dispositions before acceptance.
- Isolate dashboard test builds and reports per run, stop processes owned by departing workers, retain diagnostics when a suite reaches its deadline, add repeatable runs under load, and reject staged script changes when dashboard typechecking fails.

Native acceptance was explicitly skipped for `0.3.58` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included work is retained; native acceptance for the changed dashboard loading, review, GitHub reading, session lifecycle, host environment, Cursor recovery, execution delivery, planning, story-obligation, and test-runner behavior, together with previously pending requirements, remains pending and is not reported as passing. The full credential-free deterministic suite, lint, dashboard typecheck, and self-installation check passed.

## 0.3.57 - 2026-10-07

- Renovate the dashboard frame, settings, launch dialogs, agent roster, Sessions sidebar, and story cards into a denser information radiator with credited-human avatars, clearer tool and model identity, and action icons and tooltips that explain what they do.
- Share review and terminal content in one resizable, persistent side panel; present changed files as a collapsible folder tree with change kinds, line counts, line numbers, file navigation, and a full-height diff.
- Page narrower dashboard stages without losing the current column, add a Recently done column backed by published completion records, and keep open or retained sessions with the story and original assignment that owns them across completion and workspace retirement.
- Separate unread reports and attention messages from ordinary session engagement, let Mark as read acknowledge a report without closing its session, confirm Mark as done when work may be unfinished, and route quiet completion through the same cohesive Done behavior used by the dashboard.
- Make dashboard-launched Cursor sessions reliably receive instructions through empty composers and paste chips, remain joinable after launch, survive dashboard and terminal disconnects through the production runner, and expose the runner-held sessions and screen identity in the dashboard.
- Show independent dashboard fact groups as their GitHub reads finish, preserve successful facts through sibling failures, share outstanding reads between observers, reuse unchanged blobs and reopened-project backlogs, and harden asynchronous browser journeys and partial setup cleanup against timing races.
- Strengthen execution delivery by selecting proof from every consumer of a change, naming and enforcing each mode's delivery target, observing managed Codex and Cursor CI through their native coordinator channels, and allowing mailbox completion checks to run from any directory.
- Publish completion records atomically with one-shot results, make process retrospective review opt-in for Dough Land and Story Wrap Up, and add repeatable CI-failure runs and diagnostics without retaining partial test setup.

Native acceptance was explicitly skipped for `0.3.57` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included work is retained; native acceptance for the changed dashboard frame, review, session, Cursor runner, GitHub reading, execution-delivery, completion-record, retrospective, and test-diagnostic behavior, together with previously pending requirements, remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.56 - 2026-10-03

- Deliver quiet dashboard completion reports for Codex, Cursor, and Claude Code without interrupting native sessions, preserve actionable attention and recovery details, and prepare dashboard-owned CI follow-up.
- Serve production from pinned, CI-qualifying `main` commits and publish only the requested build paths, while keeping watcher tests isolated from inherited package and environment settings.
- Allow only one open story session per machine, atomically refuse competing starts across dashboard servers, and keep a recoverable local start available when its session has not launched yet.
- Add reviewed voice dictation for session instructions with machine-local OpenAI credentials in System settings, resilient transcription recovery, and project management moved into the same settings area.
- Open a fixed story review from its card, browse the landed files and unified diffs without a separate file browser, and clearly explain when there is nothing to review.
- Show a dashboard-launched Cursor agent in its terminal from the beginning, retain the runner across dashboard restarts, and share one saved terminal theme across embedded terminals.
- Remove the manual Refresh and Retry controls now that published changes refresh automatically, ship production nerd avatars, and make server Git operations use one runner.
- Remove unedited files dropped by a newer Open Dough payload during update, refuse locally edited leftovers by default, and let forced updates remove them deliberately.

Native acceptance was explicitly skipped for `0.3.56` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included work is retained; native acceptance for the changed completion reporting, production deployment, session admission, instruction dictation, story review, Cursor terminal lifecycle, terminal theme, automatic refresh, and update cleanup behavior, together with previously pending requirements, remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.55 - 2026-10-03

- Start Cursor ad-hoc, refinement, and execution sessions from the dashboard, select a Cursor-listed model, attach the embedded terminal, and preserve a running turn through terminal detach and reconnect while retiring idle detached clients.
- Serve production from the highest published numeric release alongside development, automatically replace it when a newer release appears, and retain or restore the working dashboard when a release check, build, or startup fails.
- Persist separate development and production project lists, add validated GitHub repositories with local checkout paths, and remove configured projects while preserving their checkouts and saved sessions.
- Record and display blocking story dependencies, enforce them at execution startup, and resolve consumer agreements from completed and integrated supplier evidence while retaining unresolved developer decisions.
- Verify uncertain launches using each native host's actual listing capabilities and durable records, keep deletion failures visible while removing success announcements, and preserve project controls in compact layouts.
- Make slice planning report its refinement decision and distinguish accepted interim trade-offs from remaining concerns; prepare follow-up work for voice input, quiet refinement outcomes, and one active story session.

Native acceptance was explicitly skipped for `0.3.55` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included work is retained; native acceptance for the changed Cursor launch, model choice and terminal lifecycle, production release updates, project configuration, story dependencies, launch verification, deletion feedback, planning guidance, and previously pending requirements remains pending and is not reported as passing. The credential-free deterministic release check and full dashboard browser suite passed.

## 0.3.54 - 2026-10-02

- Let dashboard-launched Codex sessions discover the native model catalog, select an explicit model and compatible reasoning effort, or independently inherit either Codex setting across ad-hoc, refinement, and execution starts.
- Carry explicit Codex startup choices through admission, durable launch records, workspace-aware verification, and native creation confirmation, while preserving configured custom defaults and retaining recoverable conversation identities when a selection is refused or contradicted.
- Prepare the persistent dashboard project-configuration story for its next implementation work.

Native acceptance was explicitly skipped for `0.3.54` at the maintainer's request as an exception to ADR 0005. Native acceptance for the changed Codex model and reasoning-effort discovery, selection, startup, and recovery behavior, together with previously pending requirements, remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.53 - 2026-10-02

- Make dashboard session startup durable and responsive across host boundaries: prevent duplicate launches, retain creation evidence, reconcile uncertain Codex starts, preserve input acceptance, start saved-session services with the dashboard, and derive recovery wording and controls from each native host.
- Keep recorded sessions useful after their original workspace is retired by reading retained Codex reports without resuming them, preserving done marks across concurrent dashboard processes, and hardening terminal resizing, session headers, alerts, and continuation views.
- Show when a story or slice plan has changed since its last readiness review without discarding the recorded judgment, and carry that signal into execution while preserving fresh published reads during startup settlement.
- Strengthen lightweight refinement, one-shot execution, Dough Land ownership, and story wrap-up with durable preparation and start requests, safer workspace publication and auto-land cleanup, competing-owner checks, and an explicit disposition for every follow-up.
- Shorten and stabilize feedback by balancing dashboard specs across nine duration-aware CI jobs, removing incidental browser-test waits, pinning the native Node runtime, bounding prerequisite acquisition, and separating reusable native setup from repeated checks.

Native acceptance was explicitly skipped for `0.3.53` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included dashboard, Dough Land, and CI work is retained; native acceptance for the changed dashboard startup, recovery, retained-session, readiness, lightweight workflow, wrap-up, and CI behavior, together with previously pending requirements, remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.52 - 2026-10-01

- Add end-to-end Codex dashboard sessions for ad-hoc work, refinement, and execution, including durable blank or exact prompts, saved-conversation observation and recovery, embedded terminal attachment, safe done handling, and reopening the original Codex conversation.
- Make lightweight refinement and execution sessions composable: keep one-shot results for review by default, optionally land them automatically, or work in the default checkout with an explicit existing-changes confirmation, while sharing host-aware ownership, refusal, and recovery policy.
- Improve the session panel with the assigned agent portrait, maximize and restore controls, a reliable close action and Command+Shift+Escape shortcut, responsive terminal sizing, and clearer troubleshooting for unavailable Codex workspaces.
- Install a warning-free pre-commit lint hook, broaden selective lint coverage, and shorten CI feedback by partitioning deterministic and browser tests across more jobs, caching Playwright Chromium, and separating native one-shot checks.
- Refresh the released story-refinement and execution guidance and runtime payload for one-shot preparation, established-session continuation, default-checkout safety, auto-landing, and the new dashboard launch choices.

Native acceptance was explicitly skipped for `0.3.52` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included Codex dashboard and one-shot work is retained; native acceptance for the changed dashboard session controls, one-shot refinement and execution, pre-commit and CI behavior, and previously pending requirements remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.51 - 2026-09-30

- Let dashboard-launched refinement establish and publish its Preparing assignment before opening the session, hand the workspace to the refinement skill, preserve uncertain or failed starts for safe resume, and keep interactive Claude Code sessions readable when their listing omits state details.
- Let developers select the installed story-refinement options in the launch dialog, enforce exclusive option groups and availability at the launch boundary, preserve requested flags in definition order, and show them on session entries.
- Standardize dashboard-created worktrees under each project for supported hosts, teach execution and landing guidance to continue established starts and land reviewed default-checkout work safely, and include the refinement preparation runtime in the released payload.
- Animate enlarged portraits for every rotation agent and make lint and formatting consistently cover Git-tracked plus non-ignored untracked files while excluding ignored worktrees and generated output.

Native acceptance was explicitly skipped for `0.3.51` at the maintainer's request as an exception to ADR 0005. Native acceptance for the changed refinement preparation, launch options, dashboard session and workspace behavior, guidance, and previously pending requirements remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.50 - 2026-09-30

- Add composable UX/UI and Architecture focuses to story refinement so interaction choices, system consequences, applicable Accepted ADRs, and consequential trade-offs can shape the ordinary goal, scope, and examples without creating separate reports or silently choosing a side.
- Prepare follow-up work for dashboard-started refinement setup and warning-free linting, while retaining process evidence about repeated delegated-agent completion reports.

Native acceptance was explicitly skipped for `0.3.50` at the maintainer's request as an exception to ADR 0005. Native acceptance for the new refinement focuses and previously pending requirements remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.49 - 2026-09-30

- Let the dashboard establish a durable execution start before opening Claude Code, continue it through the installed execution skill, resume uncertain or server-lost starts from their workspaces, show start phases on every page, and refuse duplicate or unsafe launches without falling back past a known refusal.
- Compact the Sessions sidebar into an icon toggle with a numeric attention badge, order sessions needing attention first, and show each session as a single title-and-elapsed-time row with a clear state border.
- Expand composable story refinement with Challenge, Clarify, Investigate, and Stress-test options that can focus scope, evidence, alternatives, and failure scenarios within one coherent refinement.
- Let Dough Land safely publish retained changes made directly on the default `main` checkout, and strengthen installed execution continuity, CI lost-worker notification, and delivery acknowledgement behavior.
- Make agent rotation project-selectable, extend the Odd-e nerd collection with recognizable names, and replace dashboard photographs with cartoon portraits while keeping occupied-name calculations derived from the configured roster.

Native acceptance was explicitly skipped for `0.3.49` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included default-checkout landing work is retained; native acceptance for the changed dashboard execution, session sidebar, refinement, agent collection, CI-notification behavior, and previously pending requirements remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.48 - 2026-09-30

- Turn dashboard session history into a persistent left sidebar with keyboard and browser navigation, story-card continuity after reopening, explicit cleanup for unknown or unavailable sessions, configurable model and ad-hoc project launches, and macOS attention alerts without noisy unknown-state notifications.
- Make story refinement styles explicit and composable through shared Explore and Borrow options, surface the selection in the dashboard, check reported gaps against the story before accepting them, and observe planning premises through their real consumers.
- Add configurable agent collections to preparation and execution, including the Odd-e nerds rotation with recognizable names and portraits, while preserving assignment and publication ownership.
- Rework native-validation evidence around shared host-stream readers, replayable retained attempts, counterexample-driven assessors, and CI-derived time budgets so release and delivery claims are checked against the behavior and revision actually observed.

No additional native acceptance was run for `0.3.48` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included work is retained; native acceptance for the changed dashboard session behavior, refinement options, agent collections, validation architecture, and previously pending requirements remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.47 - 2026-09-29

- Start Claude Code refinement and execution sessions from dashboard backlog cards, retain their local launch records and live states, list recent sessions, and attach an embedded terminal that can reconnect, switch projects, or deliberately mark a session done without confusing local activity with published story state.
- Complete the remote-first execution lifecycle with recorded workspace provenance, ownership- and containment-checked worktree retirement, reusable installed commands for landing and resumable Trunk Mode closure, and safer recovery across rebases, races, unpublished bases, optional default checkouts, and sandboxed CI observation.
- Strengthen premise verification so moved behavior is traced through the scripts and features that actually execute it, and complete the retained Codex, Cursor, and Claude Code native acceptance work for one-shot, owned-context, retirement, and closure journeys included in this release.
- Add animated hover gestures for agent portraits and harden the dashboard's production build, local launch boundary, session persistence, terminal lifecycle, keyboard focus, and browser-test infrastructure.

No additional native acceptance was run for `0.3.47` at the maintainer's request as an exception to ADR 0005. Native evidence completed within the included work is retained; native acceptance for the new dashboard launch and terminal behavior, the remaining Story Branch integration command, and previously pending requirements remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.46 - 2026-09-28

- Let preparation, execution, landing, and story wrap-up operate from owned repository context and the authorized remote target without requiring a default checkout, while keeping any supplied default-checkout refresh optional, truthful, and separate from publication and cleanup.
- Choose local verification from the behavior a change affects instead of treating hosted CI configuration as a universal local gate, and harden one-shot escalation admission, substitute journeys, and assessment around the state actually accepted by the remote.
- Add the Terry Talks project and resolve percent-encoded backlog link paths during startup.
- Complete Claude Code native acceptance for one-shot escalation, retain the accepted Codex cases, and reorganize the remaining Codex and Cursor work into explicit host-specific acceptance stories.

No additional native acceptance was run for `0.3.46` at the maintainer's request as an exception to ADR 0005. The included Claude Code one-shot escalation evidence and accepted Codex cases are retained; remaining Codex and Cursor acceptance, native acceptance for the changed remote-first workflow, local-verification, dashboard-navigation, and percent-encoded-link behavior, and previously pending native requirements remain pending and are not reported as passing. The credential-free deterministic release check passed.

## 0.3.45 - 2026-09-28

- Let slice planning resolve fixable boundary, sizing, cumulative-design, and proof-ownership concerns through in-scope plan refinement before its final readiness assessment, while preserving explicit stops for missing inputs and human-owned decisions and granting no execution or publication authority.

No additional native acceptance was run for `0.3.45` at the maintainer's request as an exception to ADR 0005. Native acceptance for the conditional slice-plan refinement behavior and previously pending native requirements remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.44 - 2026-09-28

- Give dashboard story and agent-roster views project-aware URLs, preserve the selected project, view, and focus through browser Back and Forward navigation, normalize invalid routes, and open external and repository links in new tabs.
- Make execution process retrospectives opt-in when a project explicitly enables them or the request includes them, while keeping product review as the default and retaining explicit skip controls.
- Complete native Claude Code acceptance for unlisted and queued one-shot publication against the revisions actually accepted by the remote, and add reusable fixtures and observations for those journeys.

No additional native acceptance was run for `0.3.44` at the maintainer's request as an exception to ADR 0005. The included Claude Code one-shot evidence is retained; Codex, Cursor, and one-shot escalation acceptance, native acceptance for the dashboard and retrospective-selection changes, and previously pending native requirements remain pending and are not reported as passing. The credential-free deterministic release check passed.

## 0.3.43 - 2026-09-27

- Add explicitly selected one-shot execution for trivial unlisted or queued work, publishing only the verified result, closing queued work atomically, and escalating growing attempts into ordinary tracked execution without leaving partial claims behind.
- Make planned execution proceed one slice at a time in plan order, verify decisive planning premises before readiness, preserve a story's readiness when sibling work changes, and read section-linked plan homes without accepting links owned by another entry.
- Strengthen delivery and CI recovery: report what repair-stash restoration actually applied, keep paused work when a conflicting restore applies nothing, preserve CI-pause ownership across delegation, isolate every runner setting, reproduce selected checks in CI's container environment, and identify the exact failing shell check.
- Expand the dashboard's assignment view into an agent roster with refreshed human avatars, source-backed human credit, honest unknown and uncertain states, independent slice clocks, and isolated parallel browser-test servers.
- Preserve lasting product rules and architectural knowledge before temporary story, plan, execution, and retrospective records are retired, and carry Proudly Found Elsewhere analysis through a maintained design boundary.

No additional native acceptance was run for `0.3.43` at the maintainer's request. Native evidence completed within the included premise-verification work is retained; native acceptance for the new one-shot, sequential execution, planning-record, CI-recovery, dashboard, and cleanup behavior, along with previously pending native requirements, remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.42 - 2026-09-27

- Keep shared execution workspaces safe for concurrent writers: isolate delegated-agent and coordinator commits to owned paths, pause CI repair with one exact private stash entry, and stop tracking local execution-worktree pointers in published history.
- Make admitted and queued work follow one canonical plan rule, including plans stored under `.planning/slice-plans/`, section-linked plans, own-home plan declarations, no-change investigations, and explicit refusals for missing or conflicting record links.
- Credit the configured developer exactly once alongside the assigned agent on published Takes, preparation boundaries, guided commits, closure and replay commits, Story Branch integration merges, and backlog merge commits; refuse publication when required attribution is unusable.
- Speed up and strengthen deterministic feedback with event-driven CI observation, immediate checks for newly registered revisions, shared installer and updater payload comparisons, reused fixtures, longest-first scheduling, per-job timing artifacts, and enforceable CI time budgets.
- Give the dashboard a dedicated development port, a more compact project header, and safe bottom clearance for revealed or keyboard-focused content.

Native acceptance was explicitly skipped for `0.3.42` at the maintainer's request as an exception to ADR 0005. Native acceptance for the changed execution, planning-record, attribution, CI-observer, and dashboard behavior, along with previously pending native requirements, remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.41 - 2026-09-26

- Admit accepted standalone work that no backlog list holds into one published Taken claim before implementation, resume that exact claim, and close it through ordinary wrap-up; give new retrospective corrections a seed-backed story instead of a plan-only identity.
- Make preparation assignments safer to end: release a lost workspace's assignment only by its exact allocation and explicit developer confirmation, stop a prepared draft from landing after its story leaves the queue, and centralize assignment state behind one shared reader.
- Attach managed Claude Code CI observation to the coordinator identity supplied by `CLAUDE_CODE_SESSION_ID` when explicit session input is absent, while keeping explicit input authoritative and reporting missing identity as a coverage gap.
- Reduce duplicated installer and payload-update work with shared release fixtures, declaration-based link checks, single owners for each protection, failure-propagation coverage, and longest-first scheduling for the deterministic suite.
- Rename executable-plan records to the Slice Plans convention and sharpen the dashboard's agent portrait hover with full-resolution assets.

Native acceptance was explicitly skipped for `0.3.41` at the maintainer's request. Native evidence completed within the included first-Claude-CI-attachment work is retained; native acceptance for the other changed preparation, execution-admission, dashboard, and test-runtime behavior, along with previously pending native requirements, remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.40 - 2026-09-26

- Publish story-preparation assignments before refinement and planning, preserve newer ownership through resume or abandonment, release assignments on landing, and show each Preparing story with its developer in the dashboard.
- Make execution startup return one compact, recoverable result, prove readiness once through the first-delivery journey, publish Story Branches when work is Taken, and observe the selected CI workflow without depending on its display name.
- Add recognizable agent portraits and tool and execution-mode marks to dashboard Taken cards, including an enlarged portrait view, while keeping recorded host and ownership facts together.
- Make the deterministic suite quieter, faster, and easier to diagnose by parallelizing independent checks, reporting only failures, bounding CI duration, exposing interrupted checks, and replacing timing sleeps with event-driven synchronization and complete fixture teardown.
- Preserve every executable-plan slice when Markdown contains inline or fenced code, validate completion-record guidance by behavior, and keep successful product-backlog Git operations silent.

Native acceptance was explicitly skipped for `0.3.40` at the maintainer's request. Native acceptance for the changed preparation, execution, dashboard, and test-runtime behavior, along with previously pending native requirements, remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.39 - 2026-09-25

- Carry the selected agent profile through execution startup, workspace authorship, publication, CI observation, resume, and backlog completion so one stable identity owns the work and is released when that work closes.
- Follow each Taken story's published Story Branch in the dashboard, refresh branch progress independently from trunk, and show its recorded slice progress and current-slice clock while preserving explicit gaps and resilient trunk refresh when branch observation fails.
- Publish an execution-complete plan record with required product advice, show completed work as awaiting wrap-up with its advice and completion time, and let wrap-up apply that durable handoff in a later session.
- Keep local development and regression feedback steadier by removing Vite's native-loader warning, making process fixtures insensitive to colored output, and tightening branch-read and clock test synchronization.

Native acceptance was explicitly skipped for `0.3.39` at the maintainer's request. Native acceptance for the changed execution, dashboard, and completion-handoff behavior, along with previously pending native requirements, remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.38 - 2026-09-24

- Give every Taken work item a published, rotating `<Name>-chan` agent profile, preserve its identity and authorship across resume, release it on completion, and harden selection against concurrent claims and bare-repository worktrees.
- Show the owning agent, execution mode, branch context, host, and model on dashboard Taken cards while keeping missing or unreadable profile data explicit and using the existing authenticated GitHub read boundary.
- Complete the delivery-evidence native acceptance story across Claude Code and Codex, unify promise-status interpretation across observers, and make CI-observer and native-watchdog fixtures more deterministic and bounded.
- Simplify retained preparation and bug-fixing workspace handling around the shared Dough Land publication and retirement workflow, while preserving unrelated or unresolved work.

No additional native acceptance was run for `0.3.38` at the maintainer's request. Native evidence completed within the included delivery-evidence work is retained; native acceptance for the new agent-profile behavior and previously pending requirements remains pending and is not reported as passing. The credential-free deterministic release check passed.

## 0.3.37 - 2026-09-24

- Add the explicitly invoked `dough-land` workflow to commit all reviewed changes from an owned worktree, publish them through the shared publication contract, safely refresh the default checkout, and retire the worktree only after trunk contains its tip.
- Route retained preparation, bug-fixing, and retrospective results through that shared landing workflow, keeping retrospective records in their owned checkout instead of writing to the default checkout.
- Reuse Dough Land's retirement rules after wrap-up completion evidence is settled, removing duplicated landing and cleanup guidance while preserving existing closure outcomes.

Native acceptance was explicitly skipped for `0.3.37` at the maintainer's request. The credential-free deterministic release check passed; native acceptance for the new landing workflow and previously pending native requirements remains pending and is not reported as passing.

## 0.3.36 - 2026-09-24

- Correct the formatting of the startup checkout-refresh regression assertion so the release passes the repository lint gate. Product behavior is unchanged from `0.3.35`.

No additional native acceptance was run for `0.3.36` at the maintainer's request. Newly changed native behavior from `0.3.35` and previously pending native requirements remain pending and are not reported as passing.

## 0.3.35 - 2026-09-24

- Keep dashboard observations truthful when record-detail reads time out or are abandoned: show unread details as gaps, retain the standing failure until a replacement read succeeds, share browser/server read rules, and cancel owned `gh` work when its request closes.
- Clarify execution startup, CI completion, observer, publication, and wrap-up boundaries; safely refresh a clean default checkout after remote acceptance, refuse missing planned-state paths, and align regression coverage with that maintenance behavior.
- Consolidate the four delivery-evidence native journeys behind one reusable harness while preserving their scenarios, observations, assessors, selective case routing, and evidence identity.

Native acceptance was explicitly skipped for `0.3.35` at the maintainer's request. The credential-free deterministic suite passed; newly changed native behavior and previously pending native requirements remain pending and are not reported as passing.

## 0.3.34 - 2026-09-24

- Correct updater inspection guidance to include Codex's managed hook settings alongside Cursor and Claude Code, and add regression coverage that keeps the documented destinations aligned with the hook registry.

No additional native acceptance was run for `0.3.34` at the maintainer's request. Native acceptance for the updater inspection correction and previously pending behaviors remains pending and is not reported as passing.

## 0.3.33 - 2026-09-24

- Make execution startup and increment delivery recoverable from published Git state. Publish and reconcile remote claims before work begins, resume interrupted or ambiguous delivery without duplicate pushes, validate the actual candidate, and carry exact CI observation evidence through completion.
- Unify every dashboard project behind the local authenticated `gh` read boundary. Refresh only when the selected project's published main revision changes, pause checks while the page is hidden, recover from read failures and rate limits, and preserve project isolation, plan navigation, and accessible tab-style selection.
- Tighten execution, wrap-up, and retrospective guidance around when proof is judged, how native evidence is assessed, and how process findings and existing agent history are retained without leaking maintainer-only assessment into installed public workflows.

No additional native acceptance was run for `0.3.33` at the maintainer's request. Native evidence already completed within the included stories is retained; acceptance for other newly changed behavior and previously pending behaviors remains pending and is not reported as passing.

## 0.3.32 - 2026-09-23

- Close execution and story wrap-up through one shared CI-completion operation that waits for the worker to exit, preserves terminal success, failure, timeout, and unavailable-observation evidence, and keeps completion monitoring bound to the correct stream identity.
- Rework the published-work dashboard around a compact pinned Open Dough banner. Keep project selection and refresh controls available while scrolling, expose near-future direction on demand, explain preparation badges in an accessible help dialog, and document the resulting navigation model.

No additional native acceptance was run for `0.3.32` at the maintainer's request. Native acceptance for the shared CI-completion lifecycle, compact dashboard controls, and previously pending behaviors remains pending and is not reported as passing.

## 0.3.31 - 2026-09-23

- Recognize GitHub Actions push path policies that explicitly match every branch when deciding whether CI applies, while continuing to fail closed on unsupported branch or tag filters and duplicate event definitions. Preserve exact-revision coverage and ignored-only handling for these workflows.

No additional native acceptance was run for `0.3.31` at the maintainer's request. Native acceptance for all-branches push-filter handling and previously pending behaviors remains pending and is not reported as passing.

## 0.3.30 - 2026-09-23

- Route planned story claims through the canonical product-backlog writer so execution preserves identity and plan links, refuses ambiguous moves, and leaves preparation readiness under its existing owner instead of hand-building backlog entries.
- Add one bounded wait for the applicable published revision at execution and wrap-up completion. Let retrospective review overlap pending CI, retain exact success, failure, timeout, and unavailable-observation evidence, and delay final handoff or resource cleanup until that result is handled for Story Branch and Trunk Mode.
- Publish exact candidates to fully qualified remote branch refs, including the first push of a new Story Branch, while preserving the existing history, ownership, and non-force publication safeguards.

No additional native acceptance was run for `0.3.30` at the maintainer's request. Native evidence already completed within the included stories is retained; acceptance for other newly changed behavior and previously pending behaviors remains pending and is not reported as passing.

## 0.3.29 - 2026-09-22

- Show published story preparation and execution progress directly in the dashboard. Associate canonical plans with backlog entries, distinguish content-bound readiness from stale or failed evidence, display recorded slice progress and remaining work, and keep private-project reads behind the existing authenticated boundary.
- Make CI observation path-filter aware. Resolve workflow applicability from the delivered revision and Git history, keep ignored-only revisions quiet, require only checks that can cover the changed paths, and declare the runtime dependencies needed to make those decisions in installed guidance.
- Reduce CI-observer interruption without hiding uncertainty. Keep newly published revisions quiet while discovery is still plausible, emit one bounded advisory after an extended gap, distinguish pending checks from checks that were never discovered, and preserve host shutdown behavior.
- Tighten execution and planning guidance around owned workspaces, publication recovery, regression-proof prerequisites, and balanced Behavior/Structure slices so work remains independently provable without accumulating avoidable orchestration or special cases.

No additional native acceptance was run for `0.3.29` at the maintainer's request. Native evidence already completed within the included stories is retained; acceptance for other newly changed behavior and previously pending behaviors remains pending and is not reported as passing.

## 0.3.28 - 2026-09-22

- Expand the published-work dashboard from one public repository to selectable Open Dough, Doughnut, and Pygardon views. Read the private Pygardon backlog through a local `gh`-authenticated boundary, isolate overlapping project reads, preserve each last trustworthy snapshot through failures, and support the same behavior in development and built previews without exposing credentials to the browser.
- Unify preparation, execution, bug-triage, and wrap-up publication around the remote Git authority. Require command-usable owned workspaces before delegation, publish claims, verified increments, retained preparation, and closure from the owning checkout, recover rejected or ambiguous pushes without overwriting concurrent work, and maintain the default checkout as a separate best-effort responsibility.
- Keep CI evidence truthful at live-action and delivery boundaries. Reassess retained regression proof against the actual candidate, report dead detached Cursor and Claude observers or an ended Codex stream as lost coverage, and ensure late-discovered GitHub failures still reach the coordinator that owns their revision.
- Harden and speed deterministic delivery checks by shipping the publication and closure runtime dependencies, centralizing declared-payload comparison and copying, wiring workspace-publication callers into the default suite, and running independent shell checks concurrently while preserving readable failure output.

No additional native acceptance was run for `0.3.28` at the maintainer's request. Native evidence already completed within the included stories is retained; acceptance for other newly changed behavior and previously pending behaviors remains pending and is not reported as passing.

## 0.3.27 - 2026-09-21

- Add a local, accessible published-work dashboard that reads one pinned GitHub revision, presents connected Backlog and Taken stages, links cards to revision-pinned source, and preserves the last trustworthy snapshot through bounded read failures, retries, and refreshes.
- Publish an isolated execution's shared backlog claim before work begins, refuse mutation when publication is unauthorized, recover from the observed publication state, and consolidate reusable candidate publication and rebase-conflict handling across execution and planning workflows.
- Give decomposition, refinement, and slice-planning sessions one owned preparation workspace with explicit keep-and-publish, discard, retain, interruption-recovery, and close-or-retain dispositions so useful preparation is not lost or ambiguously published.
- Harden cross-tool delivery by protecting Codex and Cursor backlog edits through installed hooks, supporting backlog Git adapters from linked worktrees, recognizing realpath-equivalent direct CI entry points, and deriving installation/update inspection from the declared release payload. Complete the previously pending native Cursor/Claude compatibility proof for managed hook coexistence.

No additional native acceptance was run for `0.3.27` at the maintainer's request. Native acceptance for the new dashboard, shared-claim publication, preparation-workspace behavior, and other newly changed behavior remains pending and is not reported as passing.

## 0.3.26 - 2026-09-20

- Add an installed, script-backed product backlog workflow with stable recorded work-item identities and explicit add, place, take, complete, refresh, direction, and adoption operations. Reconcile concurrent backlog edits from their common ancestor while preserving compatible item, priority, direction, and reference changes and refusing ambiguous outcomes.
- Route product-backlog merges, rebases, and cherry-picks through installed Git-aware adapters that validate both conflicted and deceptively clean results before publication. Deliver the complete transitive runtime to Codex, Cursor, and Claude Code, and add a Claude Code guard that directs native backlog edits through those scripts.
- Separate bug exploration from repair execution with one shared temporary exploration-workspace lifecycle. Keep reproduction work isolated, close it before bounded repair begins, and integrate only authorized durable planning artifacts when larger or inconclusive work must be queued.
- Harden installer and test infrastructure by sharing platform safety and record-writing helpers, validating installed story dependencies explicitly, splitting hook-fragment handling into its delivered runtime dependency, and requiring Bash 4+ so shell-test failures cannot be masked by the macOS Bash 3.2 runtime.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.26`. Acceptance for the scripted product-backlog workflow and Git adapters, Claude Code edit protection, revised exploration-workspace behavior, and previously pending behaviors remains pending and is not reported as passing.

## 0.3.25 - 2026-09-17

- Make Trunk Mode resolve queue claims through the configured integration branch and publish verified increments from its checkout. Require local main, the refreshed remote, and the execution branch to converge on the published revision; preserve unrelated unpublished commits; and recover a raced non-fast-forward push by rebasing only the owned suffix.
- Give standalone manual-testing sessions one stable temporary branch and worktree when no checkout is already established. Reuse that identity through preparation and exploration, keep the originating checkout unchanged, clean it up only when safe, and retain exact recovery details otherwise.
- Turn decisive test-optimization checkpoints into explicit execution decisions. Stop dependent experiments when evidence invalidates the remaining strategy, preserve independently valuable work only when authorized, and carry the measured gap and affected proof into the active plan before continuing.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.25`. Acceptance for the revised Trunk Mode publication lifecycle, standalone manual-testing workspace behavior, decisive optimization checkpoints, and previously pending behaviors remains pending and is not reported as passing.

## 0.3.24 - 2026-09-17

- Add optional Trunk Mode to planned execution while preserving Story Branch Mode as the default. Publish queue claims and verified increments from an isolated worktree onto the shared trunk, rebase only the owned unpublished suffix after concurrent updates, resolve compatible edits from both contributors' intent, and leave ambiguous or repeatedly rejected publication recoverable.
- Bind Trunk Mode CI observation and repair to the exact registered published revision. Resume interrupted publication from repository evidence, exclude sibling and rewritten commits from review attribution, publish both wrap-up closure commits before deleting recoverable history, and remove execution resources only after durable publication and observer shutdown.
- Let the Cursor CI host hook attach to observer mailboxes created by another worktree of the same repository after a readiness probe, while rejecting unrelated checkouts. Add deterministic coverage for worktree mailbox identity, target-branch publication and repair, fragmented hook timing, and resume behavior.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.24`. Acceptance for the new Trunk Mode lifecycle, Cursor worktree observer attachment, and previously pending behaviors remains pending and is not reported as passing.

## 0.3.23 - 2026-09-16

- Add `dough-manual-testing` to the installable payload. Plan bounded manual or exploratory missions across web, CLI, API, desktop, or combined surfaces; recover the product oracle from current project evidence; preserve usable prepared state; and report only actionable findings, material gaps, or exactly `Good.` when coverage completes cleanly.
- Simplify the Codex CI notification binding around one yielded observer cell and one cooperative stop command. Preserve exact observer identity, deliver queued failures after yielding, avoid competing PTY readers, and report unread evidence and pending CI honestly without polling or waiting for completion.
- Add focused deterministic coverage for the documented Codex launch, fragmented event delivery, terminal reuse, cooperative shutdown, multiple pending revisions, and bounded unavailable-monitoring paths.

No additional native acceptance was run for `0.3.23` at the maintainer's request. The CI-observer work includes an existing fresh native Codex journey, but native acceptance for the new manual-testing behavior, Cursor and Claude Code coverage of the revised Codex-specific lifecycle where applicable, and previously pending behaviors remains pending and is not reported as passing.

## 0.3.22 - 2026-09-16

- Add `dough-bug-fixing` to the installable payload. Triage reported discrepancies before implementation, carry bounded fixes through the shared execution workflow, and queue larger or inconclusive reports as first-priority product work without overstating diagnosis or completion.
- Let small, well-understood requests use the isolated execution path directly through wrap-up. Return control when a planless attempt exceeds its no-replan boundary, and move genuinely oversized remaining work into ordinary planning without discarding completed work or proof.
- Remove the finished extraction and speculative-recognition machinery from skill authoring, installation, and update behavior. Review shared skills from their current behavior, deliver newly declared paths through ordinary tagged updates, and preserve collision protection without recognition-specific retirement logic.
- Tighten custom CI revision accounting by rejecting malformed revision identities and shipping the revision helper required by the execution watcher, while retaining exact-revision coverage and explicit observation gaps.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.22`. Acceptance for the new bug-fixing workflow, revised execution and wrap-up behavior, extraction-removal changes, custom CI revision handling, and previously pending behaviors remains pending and is not reported as passing.

## 0.3.21 - 2026-09-15

- Add an optional project-owned CI command adapter while preserving GitHub Actions as the empty or absent default. Commands run directly from the execution checkout, use bounded JSON discovery and diagnostic operations, and retain opaque run and attempt identities.
- Track coverage from the exact revision recorded after each confirmed ordinary or repair push. Another SHA's green result cannot cover the delivered revision; pending and successful checks remain quiet, while missing coverage and observation failures remain explicit.
- Carry locally filtered failure evidence through the existing asynchronous Codex, Cursor, and Claude Code host bridges. Diagnostic excerpts are limited to 16 KiB of UTF-8 text, raw logs remain outside agent context, repeated attempts are deduplicated, and unavailable evidence does not erase a known CI failure.
- Ship the standalone `dough-execute-plan/manuals/custom-ci.md` adapter guide through fresh installations and updates while preserving `.planning/open-dough.json` exactly.

Candidate acceptance covered the custom adapter process, exact-SHA coverage, bounded evidence, unchanged host delivery mechanisms across Codex, Cursor, and Claude Code, install/update behavior, and a fresh native Codex guidance walkthrough. Real Pygardon adapter authoring and use remain subsequent adoption work and are not claimed by this release.

## 0.3.20 - 2026-09-15

- Add `dough-test-optimization` to the installable payload with its optimization tactics and candidate-resolution guidance. Profile comparable local test runs, investigate related behavioral families, execute measured proof-preserving experiments, and distinguish demonstrated speedups from inconclusive or unsuccessful changes.
- Support resolve-only triage of recorded optimization candidates without profiling or implementation. Preserve normal test and CI coverage, plan cheaper replacement proof where warranted, and leave consequential product, architecture, or confidence trade-offs for a human decision.
- Align installer and update declarations, payload documentation, and fixtures so new installations and upgrades deliver the complete optimization guidance while protecting unrelated local files.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.20`. Acceptance for the new test-optimization behavior, together with previously pending behaviors, remains pending and is not reported as passing.

## 0.3.19 - 2026-09-15

- Make product-backlog conflict resolution reconstruct concurrent lifecycle changes from the ancestor, current, and incoming versions, preserving sibling removals and requiring staged per-identity verification before a merge, rebase, or cherry-pick continues.
- Route execution and Story Branch wrap-up through that conflict guidance as soon as a backlog conflict is detected, preserve unresolved conflicts when the installed reference is unavailable, and verify sibling backlog changes before completing integration.
- Expand shared behavioral-test refactoring guidance for stable black-box boundaries, external-only mocks, focused assertions, parameterization, builders, and complete destructive fixtures. Clarify that execution observer shutdown does not wait for CI.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.19`. Acceptance for the changed backlog-conflict, behavioral-test, execution, and wrap-up guidance, together with previously pending behaviors, remains pending and is not reported as passing.

## 0.3.18 - 2026-09-14

- Strengthen proof ownership before implementation. Inspect affected production callers of shared operations, distinguish their actual purposes, bind preservation claims to the intended installation, physical store, and predecessor, and obtain required pre-change observations before dependent changes invalidate them.
- Make delegated execution handoffs complete and usable. Own asynchronous verification through its terminal result, wait through supported host facilities without no-op calls, retire owned watches only after accounting for unread evidence, and accept substantively complete proof without cosmetic resend requests.
- Complete Story Branch Mode cleanup by removing verified integrated remote execution branches as well as owned local branches and worktrees, while preserving unique work and reporting partial or blocked cleanup accurately.
- Clarify post-change refactoring with a consistent 250-line review threshold and terminal verification ownership, and streamline execution, retrospective, wrap-up, and internal finding-triage guidance without changing their established lifecycle boundaries.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.18`. Acceptance for the changed proof-planning, delegated-handoff, refactoring, cleanup, and previously pending behaviors remains pending and is not reported as passing.

## 0.3.17 - 2026-09-14

- Make planned execution startup and recovery focused, checkout-bound, and evidence-driven. Resolve only context needed at each boundary, bind the CI runtime to the selected execution checkout, preserve trustworthy work and accepted proof through interruption or replanning, and resume from the first unproved delivery obligation.
- Continue successfully completed planned execution directly into its retrospective while keeping execution and review completion distinct. Add `--skip-retro` for an explicit one-execution exception without weakening proof, delivery, or observer-shutdown requirements.
- Add the product-backlog merge-conflict guide to the installable payload. Reconcile compatible concurrent backlog transitions from their common ancestor, preserve identity and queue intent, verify the combined result, and stop only for genuinely unresolved human decisions.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.17`. Acceptance for the changed execution, retrospective-handoff, backlog-conflict behavior, and previously pending behaviors remains pending and is not reported as passing.

## 0.3.16 - 2026-09-13

- Add occurrence timestamps to retrospective process findings. Record the reported event time in ISO 8601 with a timezone when supported, use explicit `unknown` otherwise, preserve timestamps and execution identity during rereview, and avoid inventing precision or substituting review time.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.16`. Acceptance for the occurrence-timestamp guidance and previously pending behaviors remains pending and is not reported as passing.

## 0.3.15 - 2026-09-13

- Introduce Story Branch Mode as the name and proposed lifecycle for planned execution in an isolated feature branch and worktree, with refinement and planning on `main`, retrospective in the story branch, and wrap-up integrating the completed change and learning. Record the unresolved conflict with the Accepted continuous-integration principle rather than treating the proposal as accepted.
- Allow story decomposition to inspect implementation when useful for comparative effort hypotheses while keeping technical design and implementation outside decomposition. Preserve the existing 3V story boundary and human-owned workflow decisions.
- Preserve completed plan history in Git, then remove spent plans and bulky acceptance evidence, and refocus the product backlog on a coherent end-to-end Story Branch Mode lifecycle.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.15`. Acceptance for the Story Branch Mode guidance, code-informed decomposition estimates, and previously pending behaviors remains pending and is not reported as passing.

## 0.3.14 - 2026-09-13

- Match completion claims to the smallest sufficient proof at the promised boundary. Distinguish setup supplied by fixtures or seams from behavior the product establishes, require caller-level completion when that is the promise, reuse valid evidence, and leave unavailable observations explicitly unproved.
- Reassess the premise and smallest authorized finish line before accumulating corrections, extending a plan, or responding to a simplification request. Compare the strongest relevant simpler choice, preserve compatible completed work and proof, and invoke existing-solution analysis only when evidence changes responsibility or domain fit.
- Strengthen internal retrospective-finding maintenance: rename reconciliation around retrospective findings, retain additional evidence under stable `ODF-NNN` identities, and require triaged follow-up stories to update addressed finding statuses after delivery.

Native acceptance for the changed proof and reassessment guidance in Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.14`. That acceptance remains pending and is not reported as passing.

## 0.3.13 - 2026-09-12

- Add `dough-maintain-findings` to the installable payload. On explicit request, adopt approved `DD-NNN` to `ODF-NNN` finding-code mappings while preserving finding evidence, recording former local codes, treating repeated adoption as a no-op, and leaving ambiguous or conflicting identities for human resolution.
- Require Story Branch Mode story wrap-up targeting `main` to push the integrated result to `origin` before removing execution resources or claiming completion. Resolve merge conflicts from the reasoning behind both sides when the available evidence supports a coherent result, and preserve unresolved work otherwise.
- Separate Open Dough's useful local adoption of released retrospective logging from the broader cross-tool lifecycle validation obligations. Keep those obligations pending without expanding the selected local-use story, and retain future finding recategorization and cleanup as explicitly requested later work.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.13`. Acceptance for the new finding-maintenance behavior, revised wrap-up behavior, and previously pending lifecycle behaviors remains pending and is not reported as passing.

## 0.3.12 - 2026-09-12

- Link taken planned stories directly to their slice plans while preserving each story's title, canonical link, and identity. Add missing plan links on resume without duplicating or reordering entries; keep quick stories planless and avoid duplicate links for corrections.
- Simplify story wrap-up guidance for deleting spent history, preserving active follow-up provenance, committing closure, and safely removing integrated worktree resources.
- Resolve wrap-up integration conflicts using the reasoning and evidence behind both sides, verify the resolution, and complete the merge. Preserve unresolved work for a human decision when the evidence cannot justify a coherent resolution.
- Clarify that update baselines follow the prior release's declared installed payload, with local collision protection for newly declared paths. Close completed repository story records while retaining outstanding acceptance work.

Native acceptance for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.12`. Acceptance for the changed guidance and previously pending behaviors remains pending and is not reported as passing.

## 0.3.11 - 2026-09-11

- Ship the missing bounded process-log reference required by the execution retrospective.
- Compare installed files against the recorded release's declared payload, allowing ordinary updates to add references that existed in source but were not previously shipped while preserving local collision protection.
- Align native delivery fixtures with the maintained payload inventory and verify reference installation, update, link resolution, and preservation across all three tool entry contexts.

A focused native Codex candidate check verified installed-reference use, preservation of existing log content, and the 500-line warning. Remaining native acceptance checks, including the broader cross-tool lifecycle and bounded-log behaviors tracked by SEED-010 Story 2, proceed under the maintainer's explicit exception for `0.3.11`. They remain pending and are not reported as passing.

## 0.3.10 - 2026-09-11

- Add `dough-pfe` (Proudly Found Elsewhere) and its required planning reference to the installable payload. Find existing solutions across the whole product, assess domain meaning before reuse or modularization, and stop unresolved consequential choices for the developer.
- Integrate existing-solution findings and architectural thinking into slice planning, refinement, execution, and delegation. Carry supported findings forward and revisit them only when new evidence or responsibility changes require it.
- Use brief North Star topics only for warranted temporary architectural direction. Route contrary execution evidence through the coordinator, align direction and the remaining plan before resuming, preserve human ownership of Accepted ADRs, and retire disposable topics during wrap-up only after checking active work and durable decision context.
- Clarify implementation of the simplest supported domain rule: examples do not impose arbitrary rejection limits, deferred behavior needs no machinery now, and an active plan can authorize necessary cross-subsystem structure for the current responsibility.
- Update repository architectural guidance on domain language, development lifecycle, installation and update, and the separation of temporary direction from durable decisions. Complete wrap-up of the active-backlog correction and lightweight PFE story, retaining recovery through Git.

Cross-tool native validation for Codex, Cursor, and Claude Code was explicitly skipped at the maintainer's request for `0.3.10`. Native acceptance for the changed guidance and previously pending behaviors remains pending and is not reported as passing.

## 0.3.9 - 2026-09-11

- Support executing an explicitly selected, understood story as one quick slice without inventing a plan, reviewing planless executions from available context, and converting oversized quick work into ordinary planned execution while preserving attributable work and one active backlog entry.
- Run planned execution in an owned Git worktree by default, claim work before isolation, preserve stable CI-observer behavior, commit closure durably, integrate the completed tip into the recorded target checkout, and remove only verified clean owned worktree resources.
- Let projects configure process-review selection in an optional `open-dough.json` that installation and update preserve. Bound process logs with a warning at 500 lines, refusal above 1,000 lines, and evidence-preserving replacement of lower-priority material when a write would overflow.
- Simplify active-work lifecycle around **Taken** and **Backlog list**. Completed work leaves the active backlog at wrap-up, retired completion-list vocabulary is removed, and Git remains the recovery surface for deleted execution history.
- Add the internal `triage-retrospective-findings` maintainer skill for evidence-backed follow-up recommendations, selected-story or bounded-correction creation, canonical queueing, reciprocal evidence links, and duplicate-safe rereview. It remains outside the installable payload.

Native acceptance remains pending for quick and oversized execution, planless retrospective review, the revised wrap-up and worktree lifecycle, process-review configuration, and bounded process-log behavior across Codex, Cursor, and Claude Code. This release proceeds under an explicit maintainer-approved exception for `0.3.9`; these checks remain pending and are not reported as passing.

## 0.3.8 - 2026-09-10

- Add a persistent **Taken** section to the product backlog so work whose execution has started is distinct from the prioritized queue. Authorized execution moves the existing queued entry first; resume does not duplicate or reorder it, and work absent from both active lists is not fabricated.
- Keep taken work visible through pauses, failures, plan completion, and retrospective. Story wrap-up removes the completed **Taken** entry with its other spent history, while standalone backlog maintenance can remove completed work from either active list when explicitly requested.
- Complete repository wrap-up for the finding-name work by removing its spent Quick 040 plan, evidence, and obsolete process findings while retaining current product guidance and Git recovery.

Native acceptance was explicitly skipped for the new **Taken** transition; existing native evidence does not prove that behavior. Native acceptance also remains pending for retrospective logging and the broader lifecycle-guidance requirements tracked by Story 2. This release proceeds under an explicit maintainer-approved exception for `0.3.8`; these checks remain pending and are not reported as passing.

## 0.3.7 - 2026-09-10

- Support bounded, seedless retrospective corrections throughout planning, execution, backlog prioritization, retrospective review, and wrap-up. A correction plan can remain its canonical active home without an invented feature-story seed.
- Strengthen story wrap-up so it requires recorded retrospective completion, preserves recoverable Git history, assimilates lasting product facts from spent plans, removes empty spent directories, and handles existing follow-up corrections without duplication.
- Record native story-wrap-up acceptance for Codex, Cursor, and Claude Code, covering feature-story and seedless-correction closure, refusal boundaries, product-knowledge preservation, and spent-plan deletion.
- Extend retrospective process logs with the Open Dough guidance release actually used during execution. Preserve adopted `ODF-NNN` identities, allocate non-colliding local `DD-NNN` codes, and keep uncertain, corrected, or reintroduced findings distinct.
- Add the internal `reconcile-finding-names` maintainer skill and finding-name record for evidence-based mapping to stable `ODF-NNN` identities. Keep this maintenance guidance outside the installable client payload.
- Accept same-document payload links during update verification and avoid masking `find` failures in the installer omission check.

Native acceptance remains pending for retrospective logging and the broader lifecycle-guidance requirements tracked by Story 2, including refinement and planning distinctions, cumulative design, refactoring and plan-conflict handoffs, whole-product correction planning, and whole-suite test review. This release proceeds under an explicit maintainer-approved exception for `0.3.7`; those checks remain pending and are not reported as passing.

## 0.3.6 - 2026-09-10

- Add `dough-execution-retrospective` to the installable payload: review implementation, product direction, and process efficiency; maintain process findings in `DearDough.md`; plan bounded corrections and apply authorized backlog changes. Product and process reviews can be skipped independently.
- Add `dough-story-wrap-up` to the installable payload: close completed stories after retrospective, preserve recoverability in Git, assimilate lasting knowledge, remove spent history, and prioritize existing follow-up work. Execution now preserves completed plans and evidence for these later steps.
- Keep slice planning within the triggering instruction's execution authority. Report concrete concerns without choosing the next workflow or certifying readiness, and support bounded retrospective corrections.
- Strengthen cohesive design guidance across slices: distinguish delivery examples from real rejection constraints, assess whole concepts including untouched representations and orchestration, and surface disputed restrictions for human resolution.
- Expand retrospective review to current whole-product architecture and the test suite as behavioral documentation, with bounded correction plans and preservation proof.
- Refuse edited managed hook commands across shell suffix delimiters. Increase CI timeout margin and keep prior-release payload fixtures internally consistent.

Native acceptance remains incomplete for retrospective and wrap-up behavior and for Cursor's project Claude-adapter compatibility invocation. Claude remembered-source update with fresh ADR use and native CI-watch acceptance are now recorded as passing. This release proceeds under an explicit maintainer-approved exception for those remaining native acceptance checks; they remain pending and are not reported as passing.

## 0.3.5 - 2026-09-10

Planning guidance now infers plan numbers and treats numeric timing limits as optional.

## 0.3.4 - 2026-09-09

CI host hooks: install and update portable Cursor and Claude Code observation hooks, merge them safely beside existing settings, repair missing registrations on repeat use, and preserve semantically complete configuration without rewrites.

This release uses a maintainer-approved one-release exception: Cursor's Claude-compatibility invocation and SEED-007's native Claude updated-use check remain explicitly pending rather than being reported as passing.

## 0.3.3 - 2026-09-09

Execution-related skills: add `dough-execute-plan` and `dough-post-change-refactor` to the client payload, including execution references, asynchronous CI observation scripts, and host hook fragments.

## 0.3.2 - 2026-09-08

Publish three story-refinement workflow skills in the installable client payload: `dough-resplit-story`, `dough-slice-planning`, and `dough-slice-plan-refinement`.

## 0.3.1 - 2026-09-08

Add story-related skills: `dough-story-decomposition` and `dough-story-refinement`, including their supporting references, to installation and updates for Codex, Cursor, and Claude Code.

## 0.3.0 - 2026-09-08

Fix update.

## 0.2.5 - 2026-09-08

Promote `dough-product-backlog` into the installable public payload for Codex, Cursor, and Claude Code. Install and update verification now includes the product-backlog skill alongside the updater and ADR-awareness guidance.

## 0.2.4 - 2026-09-08

Codex and Cursor now share the same `.agents/skills/` folder, avoiding a duplicate installed payload while Claude Code continues to use `.claude/skills/`. Installation and updates still serve all three tools together through the two physical skill roots.

## 0.2.3 - 2026-09-08

Install and update Open Dough across Codex, Cursor, and Claude Code together.

## 0.2.2 - 2026-09-08

Standalone installations remember their release source and version. Ordinary updates use that source without a URL and verify the installed baseline before replacement; unverifiable installations refuse without writes, and verified current versions remain unchanged. Explicit force restores the complete latest payload, including a one-time supplied-source bootstrap for legacy installations. Client changes remain reviewable and uncommitted.

Released for maintainer manual trials under an explicit acceptance exception: Cursor's candidate update and fresh-use journey passed; Codex installed-skill loading remains inconclusive, and Claude Code verification remains pending after test-launcher permission failures. Cross-platform native acceptance is not complete.

## 0.2.1 - 2026-09-07

ADR-awareness now requires only context needed for the current request and does not invent disagreement or supersession policies when those situations are absent. dough-update can assess whether installed ADR guidance could replace a local practice, retain required adopter context, and switch callers after authorized replacement. Automatic changelog presentation during install or update remains future work.

## 0.2.0 - 2026-09-06

Safe installation now selects and inspects the pinned latest numeric release. Recorded updates advance older installations, leave equal versions unchanged, and preserve newer versions. The public payload now includes ADR-awareness for Codex, Cursor, and Claude Code. Local-guidance replacement and automatic changelog presentation remain future work.

## 0.1.0 - 2026-09-06

Installer and dough-update install and refresh project-local Open Dough guidance from a supplied repository URL for Codex, Cursor, and Claude Code. Updates clone the default branch and unconditionally reinstall the fetched skill. Maintainers can prepare and tag source releases with the internal release-version skill (canonical .agents/skills/release-version/SKILL.md, plus a thin Claude Code discovery pointer only). The installer does not distribute that internal skill or the repository AGENTS.md acceptance guard. This release does not add version-aware updates or automatic changelog display during install or update.
