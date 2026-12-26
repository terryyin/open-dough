# ODF-150 — open-dough execution evidence

[Canonical finding, response and assessment](ODF-150.md#odf-150).

### Additional retained evidence — open-dough (2026-11-01)

**Source:** [DearDough.md](https://github.com/terryyin/open-dough/blob/d042a04e0fb53e3e3f66ddf6d9b34156e5785e2c/DearDough.md).

- Execution: SEED-163#reliably-report-dashboard-wrap-up / plan 367 / first related implementation `938f2f1e9224eb6503654fec1b8a3b033ccdd64e`
  - Timestamp: 2026-10-28T14:19:12Z (CI failure on slice 3 SHA `242e5fe7`) · Tool: Cursor · Model: auto · Open Dough release: 0.3.73
  - Evidence: plan slice 3 accepted proof named `story-branch-landing-capture.spec.ts` / later-publication twin plus unit coverage; CI run 40704491019 job `dashboard (3/12)` failed `story-branch-retained-landing.spec.ts:43` (ZodError requiring `landing` on second integrate). Repair `804e7d7f` asserts `already-accepted` without a landing field after expectation clear. Coordinator transcript `3fc700d8-1e3b-486e-82de-cd7b0c5e26e7` stashed slice 4 for that repair.
  - Observed effect: one owned CI failure and one assertion repair before slice 4 delivery; the sibling retained-landing journey was not in the slice's focused proof.
  - Inference: recurrence of focused-neighbor selection missing an existing consumer of the same second-integrate / no-landing contract after open-expectation clear.

- Execution: SEED-199#mobile-session-screen / plan 425 / first related implementation `eaa0237881d704ee46711d8bc4fb188401b6ec94`
  - Timestamp: 2026-10-31T13:07:38+08:00 (repair commit `a8ff15c2`; CI run 41165181622 attempt 1 on slice-1 SHA `eaa02378`) · Tool: Cursor · Open Dough release: 0.3.78
  - Evidence: plan Decisive premises listed header-UUID consumers (`agent-terminal*`, touch/session-management/sidebar) and slice-1 accepted proof included `final-report-touch*` but not `session-workspace-retirement.spec.ts` or board-paging / stacking look specs. CI failed Final-report UUID asserts and `expectNoSidewaysScrollAndWholeText` ellipsis reads. Repair `a8ff15c2` updated those consumers and added title-toggle negative margin; coordinator transcript `363e0b94-67d5-49d4-b77d-48deec743aed` stashed in-progress slice 2 for the repair, then removed the clipping margin during slice-2 acceptance (`533e9750`).
  - Observed effect: one owned CI repair commit before slice 2 delivery, plus follow-on title-toggle CSS correction after the repair’s margin clipped expanded titles; slice-2 work was stashed and restored around the repair.
  - Inference: recurrence of focused consumer selection missing existing Final-report header and look-spec consumers of the same compact-header contract after local owner proof passed.

- Execution: SEED-204#attach-image-at-launch / plan 427 / first related implementation `59c47d4c2183cbb908d645f649a37bbde063abb0`
  - Timestamp: 2026-10-31T10:45:36Z (CI failure run 41194050673 on slice-2 SHA `59c47d4c`) · Tool: Cursor · Open Dough release: 0.3.79
  - Evidence: slice 2 accepted proof named `agent-launch-ad-hoc-attachments.spec.ts` and `boundary/developer-part.spec.ts`. CI run 41194050673 failed existing launch-dialog layout/model consumers (tab order / sideways scroll) and exact instruction-byte expectations after Attach images changed `LaunchDialog` and `developerPart`. Repair `752504ff` hid the file input from tab order, constrained attachment layout overflow, and restored exact-byte `developerPart`. Coordinator transcript `9b247773-9b4c-456b-9be3-4f21c7043f14` stashed in-progress slice 3 around that repair. Distinct from later unrelated Recently-done WebSocket mock flake repair `305513aa` on slice-3 SHA.
  - Observed effect: one owned CI failure and one dialog/first-input consumer repair before slice 3 delivery; layout and exact-byte consumers were outside the slice's focused attachment proof.
  - Inference: recurrence of focused consumer selection missing existing LaunchDialog layout and `developerPart` byte consumers after local owner proof passed (ODF-150).

- Execution: SEED-198#responsive-project-header / plan 424 / first related implementation `1554cd81d83386549eead40df7abdbc1bf00698b`
  - Timestamp: unknown (2026-10-31 Asia/Singapore; after slice-3 header proof green and during full `npm run test:dashboard`, before publish `c5927db4` 17:29 +08) · Tool: Cursor · Open Dough release: 0.3.78
  - Evidence: coordinator transcript `5220567c-77df-404c-a6d2-7abf6ccb5d69` L90–L94 — focused header/touched proof green; full suite then failed phone-width journeys that still clicked hidden project radios; coordinator fixed callers onto `chooseProject` / `expectProjectChoice` / `shownProjectControl` before delivery. Published with those helpers in `c5927db4`.
  - Observed effect: no owned CI failure from this miss (caught locally by the wider suite before publish); extra repair loop on phone-width selection consumers already in the suite.
  - Inference: qualified recurrence of focused/owning-surface proof missing indirect callers of the changed project-selection contract once the tab radios hide at ≤400px.

- Execution: SEED-205#logo-sidebar-toggle / plan 430 / first related implementation `63c7699e57ce9ec57112e30434df07e944d3eaea`
  - Timestamp: 2026-10-31T23:13:50+08:00 (repair commit `539b192b`; CI run 41212447397 on slice-1 SHA `63c7699e`) · Tool: Cursor · Open Dough release: 0.3.79
  - Evidence: slice 1 accepted proof named banner/Sessions/passive-mark specs (`dashboard-header*`, `frame-sessions-look`, `frame-board-look`, `system-settings-look`, `sessions-sidebar`). CI failed many shards on `expectNoSidewaysScrollAndWholeText` without `compactProjectSelectCut` after designed compact-title truncation, and `source-navigation.spec.ts` treated Sessions' decorative `img.product-mark` (`alt=""`) as injected content. Repair `539b192b`. Later owned CI also failed `preparation-legend.spec.ts` at high zoom against banner geometry (repairs `d470063c`/`5f9ca93c`/`d62f0a66`; separate iterative-repair note DD-377). Coordinator transcript `1bca2eeb-150d-41d1-ab95-a929db66954e` stashed in-progress slice 2 for the truncation repair.
  - Observed effect: one multi-shard owned CI failure and one consumer/locator repair before slice 2 resumed; later banner-geometry consumers of the same one-line banner change failed separately in prep-legend.
  - Inference: recurrence of focused owning-surface proof missing page-wide whole-text and decorative-mark consumers of the changed compact banner contract after local owner proof passed (ODF-150).

- Execution: SEED-192#browse-test-purpose / plan 429 / first related implementation `ab73ddd47574e48447445e385c6fe5d91194fc68`
  - Timestamp: 2026-10-31T15:16:34Z (CI failure run 41214067769 on slice-2 SHA `2b74f403`) · Tool: Cursor · Model: auto · Open Dough release: 0.3.79
  - Evidence: slice 2 accepted proof named `intent-gherkin-browse.spec.ts`, `boundary/authenticated-read-intent-locations.spec.ts`, and frame not-configured consumers; it added `pathContainedInIntentLocations` on `file-at` admission. Existing `boundary/authenticated-read-boundary.spec.ts` committed-last cases still asserted unchanged `ghCalls().length` on unreachable refusals. CI failed that call-count on `2b74f403`, then again on `9c6bf664` and `16e8ffc4` (same cause). Repair `75cf1785` (run 41253114575 green) allows the pinned settings read and extracts `authenticated-read-committed-last.spec.ts`. Coordinator transcript `04bc7742-683e-41b1-995f-2fdbc6947449` L122–L133; repair Task `dd709676-9080-447c-a3db-adcfbeb6cea6`. Same delivery also typechecked a missed `tree` exhaustiveness consumer in `revisionReuseOrigin.ts` before slice-2 publish.
  - Observed effect: three owned CI failures of one admission call-count contract across slices 2–4; one expectation/spec-split repair before slice 5 close; slice-5 plan work stashed and restored around the repair.
  - Inference: recurrence of focused Intent/admission proof missing an existing boundary call-count consumer of the shared `file-at` refusal path after local owner proof passed (ODF-150).

### Retained source evidence — Open Dough (2026-11-04)

- Execution: SEED-225#restore-dashboard-responsiveness (plan 456-restore-dashboard-responsiveness; first implementation commit `fc23efe0c5926dfc7a42aacb8de00e8e3b9fb75d`)
  - Timestamp: unknown (2026-11-03 CI run 41650965339 on `fc23efe0`; 2026-11-04 whole-suite run before `0eec7393`) · Tool: Claude Code · Model: claude-opus-5-5 · Open Dough release: unknown (installed skills in source checkout; VERSION 0.3.83)
  - Evidence: (1) slice 1 added `~/.open-dough/dashboard/incidents/`; its consumer trace searched changed symbols, and CI run 41650965339 failed `project-remove.spec.ts:152`, an exact listing of that folder; repair `fb8e6b05` changed five listing specs. (2) slice 9 moved settled attempts to the history answer; its trace and 964-spec family run passed, and the final whole dashboard suite failed `production-watcher-updates.spec.ts:124`, which read `.attempts` from a raw `/__agent-launch` response; fixed before the slice 9 commit.
  - Observed effect: one CI repair cycle (stash, repair agent, refactor agent, publication) and one late test fix; no product rework.
  - Inference: both consumers depended on the changed effect (a folder appearing; an answer field's contents) rather than on a changed symbol, so term-based tracing could not reach them; the whole-suite gate caught the second before publication.

### Retained source evidence — Open Dough (2026-11-07)

**Source:** [Open Dough / DearDough.md](https://github.com/terryyin/open-dough/blob/626ecc24b28c398eaa4543e19936a415c526c0e9/DearDough.md#odf-150).

- Execution: SEED-232#share-published-git-refreshes (plan 468-share-published-git-refreshes, first implementation commit `aa37bdf36d4a5b8596d71a6544156186a22dfc5d`)
  - Timestamp: 2026-11-04T15:51:35Z (CI run 41862069163 attempt 1 on `aa37bdf36`) · Tool: Cursor · Open Dough release: unknown (installed skills in source checkout; VERSION 0.3.83)
  - Evidence: slice 1's plan proof named the new listing/listing-failures specs plus existing revision-check, shared, waiter, `shared-observation`, and `github-requests` cases, and rewrote only the shared-spec "later check asks again" expectation. Giving the listing its own tracked `AbortController` changed disconnect ownership; CI failed `authenticated-read-subprocess-lifecycle.spec.ts` (expected SIGTERM on revision-check abandon) and `auto-refresh-visibility.spec.ts` (expected heads check still conditional on the pre-hide revision). Repair `ec9babc1e` aligned those consumers without product change. Coordinator transcript `73c2f3cf-dcc7-4769-b1b5-b54c5265e809`; repair agent `ce5156b2-a142-4306-a841-80fb98917e9b`.
  - Observed effect: one failed CI run on the slice-1 SHA, one owned repair/refactor/publish cycle before slice 2, and a stash/restore of in-progress work around the repair.
  - Inference: qualified. The lifetime change's consumers still asserted last-waiter abort; focused proof followed the named listing reuse surface and left those contracts for CI.

### Retained Open Dough evidence (2026-11-08)

[Source revision](https://github.com/terryyin/open-dough/blob/cf1ea1debbd50eac9cfe73a2e6a6782597764fdf/DearDough.md). The first execution missed a test root and the refactor caught the defect before commit. The second reported its gap and supplied useful contrary evidence about the cost of the rule on a structure-only move.

- Execution: SEED-260#restore-default-test-timeouts (plan 502-restore-default-test-timeouts; first related implementation commit `6e6d16cef09551a1bd589ba1ec8be6c5cc970f1c`)
  - Timestamp: 2026-11-08T00:23:57+08:00 (commit time of slice 5 revision `8aeb3c1cc`; the refactor pass found it before that commit) · Tool: Claude Code · Model: claude-opus-5-5 · Open Dough release: 0.3.88 (installed `.claude/skills/dough-update/VERSION`)
  - Evidence: slice 5 implementation proof ran 38 `dashboard/tests` consumers of `controlReachability.ts` but not `dashboard/frontend-tests/control-reachability-observation.spec.ts`; the refactor pass ran it and it failed at `:37` ("a control revealed by earlier scrolling is still checked")
  - Observed effect: the single-pass reachability check silently dropped controls revealed by scrolling until the refactor agent fixed it before commit
  - Inference: the consumer selection was built from one test root; the coordinator's later briefs added "include frontend-tests and backend-tests consumers"
- Execution: SEED-269#recover-terminal-insert (plan 519-recover-terminal-insert; first related implementation commit `8bd83312df1f74f40b49ea914d605794dc45d3fe`)
  - Timestamp: unknown (2026-11-08, slice 1 acceptance before its commit at 2026-11-08T12:28:19+08:00) · Tool: Claude Code · Model: claude-opus-5-5 · Open Dough release: 0.3.90 (installed `.claude/skills/dough-update/VERSION` in the execution checkout)
  - Evidence: slice 1 moved the `codexProtocol` fixture body in `dashboard/tests/support/codexLaunch.ts` into an export; the implementer ran `dashboard/tests/terminals`, `dashboard/tests/sessions` and one launches spec and reported the other `dashboard/tests/launches`, `dashboard/tests/review` and `dashboard/backend-tests` consumers as not run. The coordinator then ran them: 1332 passed, 1 skipped, 16.6 min
  - Observed effect: the gap was reported, not silent, and no defect escaped; acceptance waited 16.6 min on a byte-identical fixture move
  - Inference: differs from earlier rows. The implementer stated the gap honestly, so the brief's consumer rule worked; the cost comes from a structure-only test-support move whose consumers span every root

### Retained source evidence — Open Dough (2026-11-10)

**Source:** [Open Dough / ODF-150 — Implementation proof misses indirect consumers](https://github.com/terryyin/open-dough/blob/220026a4e1b8409ffa81f50cd8e3130945ff8472/DearDough.md).

- Execution: SEED-261#map-published-work-test-data (plan 508-map-published-work-test-data; first related implementation commit `8ea16d198c25169e76fc747377693540c7164b03`)
  - Timestamp: 2026-11-08T02:38:39Z (failed CI job completion)
  - Tool: Codex
  - Open Dough release: 0.3.90 (installed .agents/skills/dough-update/VERSION at the established Take)
  - Evidence: Slice 3's 50-job selection in `e85d59b0:.planning/slice-plans/508-map-published-work-test-data/PLAN.md` did not include `workspace-publication.test.mjs`. [Run 42439000527, test shard 1](https://github.com/terryyin/open-dough/actions/runs/42439000527/job/128603980600) failed because `publishReadyAssessment` still supplied the old digest fields.
  - Observed effect: One published increment failed CI. Slice 4's existing `expectedBasis` repair passed the exact job, and run 42440063442 passed the Node shards.
  - Inference: The old call crossed a skill test case module into the shared Node preparation adapter. The focused selection did not exercise that import chain.
- Execution: SEED-283#keep-done-story-intent-pinned (plan 550-keep-done-story-intent-pinned; first related implementation commit `c5edb96346b68c9397a775fbfc81c9357d40e13e`)
  - Timestamp: unknown (2026-11-09)
  - Tool: Codex
  - Open Dough release: 0.3.92 (installed `.agents/skills/dough-update/VERSION` at established claim `2ee6aa08a70a414caba882a971b77da90d06ac79`)
  - Evidence: Slice 1's local full Intent proof passed, but [CI run 42557683177, dashboard 11/12](https://github.com/terryyin/open-dough/actions/runs/42557683177/job/128966952090) failed `configuration/project-hide-sessions.spec.ts`. Restoring a hidden project retained an uncatalogued selected Done story; the journey still expected current-tree locations failure after Done source selection had stopped using current-tree fallback. The accepted repair and unchanged whole hide/session/selection journey are retained at `fa740edaf:.planning/slice-plans/550-keep-done-story-intent-pinned/source-review.md`, CI repair section.
  - Observed effect: One published increment required an owned CI repair, independent refactor/publication, and exact stash/restore of in-progress slice 2. Repair `fea15e65c` asserts retained identity, historical absence and no current browser; strict focused proof and the later whole Intent gate passed. Final candidate CI was still pending at retrospective.
  - Inference: The dynamic hidden-project restore path consumed the changed Done fallback outside the Intent directory; the initial accepted consumer proof missed that enclosing journey. No product defect is inferred from that obsolete expectation. Separately, the read-only retrospective traced a still-readable catalogued Done workspace through `storyReviewRequest.ts`/`storyReviewSnapshot.ts` to a live snapshot rejected by `useHistoricalIntentLocations.tsx`, despite recoverable published history. Completion fixtures always remove that workspace; `review/story-review-story-branch-landed.spec.ts` explicitly preserves the readable-workspace lifetime. Root retains this original outcome gap for correction before execution completion. This code-path finding is not a fresh browser reproduction.

### Further occurrences — Open Dough (2026-11-13)

[Source log](https://github.com/terryyin/open-dough/blob/07407e12b40115862205041f03e27851b361cfb2/DearDough.md#L28).

- Execution: SEED-298#insert-common-prompts-in-the-dashboard-terminal (plan 574; first implementation `0e258a2f7441b8a253f54860f0b9e56ed56a984d`)
  - Timestamp: unknown
  - Tool: Codex
  - Open Dough release: 0.3.94
  - Evidence: Original delivery added two dashboard specs without the pre-push shard preview required by `dashboard/tests/shards.md`. Final trunk CI run 42807295291, shard 4, hit its suite deadline after 371 passed tests; three cases never started. The maintained preview revealed 102 unrecorded specs. An unpublished refresh candidate used passing main run 42803799326; publication then found `f06b46597` had refreshed from a failed partial source. Reconciliation preserves its product changes and refreshes all 960 current specs from all twelve artifacts of its successful main run 42808747192, with exact-once selection. The two new specs were on shards 8/9, so they are not attributed as the direct failure cause.
  - Observed effect: one owned CI failure and a reconciled timing-record repair before closure; focused terminal proof missed the suite-discovery/allocation consumer. Shard 4 also had a broad 1.740 median slowdown; neither infrastructure nor the refresh as its sole cause was claimed. Final hosted margin remained a required CI gate before closure.

- Execution: SEED-285#retry-a-slow-landed-ci-build (plan 569; first implementation `8aeda2ade7baf09656cd6823e3031ebbf1a797ce`)
  - Timestamp: unknown (2026-11-10 execution)
  - Tool: Codex
  - Open Dough release: 0.3.94 (checkout-bound installed guidance)
  - Evidence: CI run 42800107133/1 at `8aeda2ade` failed native identity from a new shared MakeMe runtime import of the dashboard timing marker. Native fixture roots intentionally copy tests and src. Repair `0fb7f0226` removed that runtime dependency and retained independent test-domain timing facts; plan 569 `ci-repair-1.md` preserves diagnostics and native proof. Later owned runs42832244638/1 and42845502760/1 exposed the enclosing settings touch journey's last-fact/action adjacency assumption after the new follow-up setting; plan569 `ci-repair-3.md` retains the exact failing baseline and seven-case repaired proof with unchanged strict touch checks.
  - Observed effect: an owned published failure required pause, independent repair/proof and restoration of in-flight slice 2. No installation boundary was widened.
  - Inference: shared builders' fixture-materialization consumers belong in the changed import contract's proof; full dashboard timing proof could not expose the absent dashboard tree.

- Execution: SEED-307#apply-shared-page-object-rules-per-entry (plan 590; first implementation `48fd7667f08c15e5121be38593e11fb659f20298`)
  - Timestamp: unknown (2026-11-11 execution; exact event time not retained)
  - Tool: Codex
  - Open Dough release: 0.3.95 (checkout-bound installed VERSION at accepted Take `80d20ed9e`)
  - Evidence: Published slice 2 `f31723244` linked delegation to new `test-entry-rules.md` before declaring that reference/runtime closure; CI run43010890708/1 test3/3 failed `tests/payload-declaration-links.sh`. Repair `e2806cc5e` added the complete closure and ran real install/update plus grouped/historical declaration readers. Recover proof at `fd9612e2891d4ca12bfc6bbd83718ec6b51326cb:.planning/slice-plans/590-apply-shared-page-object-rules-per-entry/ci-repair-observations.md`.
  - Observed effect: one owned dependency-closure CI failure, paused next-slice work and an independent repair before resuming. The same run's watcher teardown budget defect had a separate accepted solution; it is not attributed to this omission.
  - Inference: linking promoted runtime prose makes its delivery inventory an immediate consumer; a later installation slice does not postpone that compatibility proof. Matches ODF-150's indirect-consumer omission; no new framework or duplicate finding is needed.

- Execution: SEED-320#open-terminal-only-without-a-custom-instruction (spent plan 597 recoverable at before-cleanup `f595336fb608dcfebfaa01685141db1b61fbcaf6`; first implementation `43782e67d4ae1a68a3d5e1cffaafbc13e2a588e6`)
  - Timestamp: unknown (2026-11-12, about 09:55–10:10+08:00)
  - Tool: Claude Code
  - Model: claude-fable-5-2
  - Open Dough release: 0.3.96 (checkout-bound installed `.claude/skills/dough-update/VERSION`)
  - Evidence: slice 1 changed `dashboard/tests/support/cursorSessionReading.ts` `openTakenCursorSession`. The implementation return listed its consumers as the Cursor session specs of the plan's premises table and ran those; the refactor agent's trace found `support/cursorSessionRecovery.ts` also calls it, reaching nine more specs (`cursor-session-recovery-wait`, `-restart`, `-replacement`, `cursor-runner-replacement`, `-controls`, `cursor-runner-helper-survival`, `cursor-session-scope-continuation`, `-noninterference`, `cursor-session-alerts`). The coordinator computed the transitive importers (22 specs) and ran them before publishing `43782e67d`.
  - Observed effect: one extra 7-minute local run before publication; no failure reached CI from this cause.
  - Inference: the implementer selected proof from the plan's list of failing specs, not from importers of the support module it changed; the consumer-trace output was dominated by plan-file matches.

- Execution: SEED-300#express-board-test-intent-through-page-objects (plan 584; first implementation `7bb1e73355fdb4b9c4d0c729f8df17892dfeb128`)
  - Timestamp: unknown (2026-11-13, slice 9 delivery about 08:30+08:00; CI failure reported about 09:50+08:00)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.97 (installed `.claude/skills/dough-update/VERSION` at Take `6d102beae`)
  - Evidence: slice 9 made `dashboard/playwright.config.ts` import the new `tests/support/browserArgs.ts`. Its consumer trace listed `innerPlaywright.ts`, `proofRecordRun.ts` and backend runner specs as out of scope, but did not reach `tests/support/local-test-suite-checkout.mjs`, which copies the config together with a fixed list of its imports. CI run 43349861593 job "test (2/3)" failed `tests/support/local-test-suite.test.mjs:125` with ERR_MODULE_NOT_FOUND for `browserArgs.ts`; repair `974e2b7f` added the path to that list.
  - Observed effect: one failed CI run and one repair publication after the slice was published.
  - Inference: the trace was run from the changed module's importers; a file that reads the config as text and copies its relative imports is not an importer, so path-based tracing missed it.

- Execution: SEED-330#invoke-custom-ci-rebuilds (plan 606; first implementation `5bad29b07b263aa42a777fa8fbc1d24de03b102e`)
  - Timestamp: unknown (2026-11-12 CI event; exact occurrence time not retained)
  - Tool: Codex
  - Open Dough release: 0.3.97 (checkout-bound installed VERSION at established claim `1117582709db72b2c3bc842ef4e388d9e6866a8d`)
  - Evidence: Slice 2 `b2899a8f5` extracted `ci-command-attempt.mjs`, imported by promoted `ci-proof-read.mjs`, without its payload declaration. CI run43235536671/1 failed four native evidence families. The repair reproduced both those omissions and actual installed `ERR_MODULE_NOT_FOUND`; `b51be060e2efde855d8cdb27d51bee0d7cd6667b` added the declaration and installed-reader proof in both roots after fresh install/update and unavailable release source. Plan606 source-review at that repair retains exact commands; 17 focused checks passed.
  - Observed effect: one owned published CI failure paused in-flight slice3, which was preserved and restored around an independent repair. Source transport/proof tests alone had not established installed dependency closure.
  - Inference: Matches the existing indirect-consumer omission: extracting a promoted runtime dependency immediately reaches the assembled payload and native fixture identity, regardless of the later documentation slice. No claim of measured isolated cost or released-user impact.

### Retained source evidence — Open Dough (2026-11-15)

**Source:** [Open Dough / ODF-150](https://github.com/terryyin/open-dough/blob/face6fd05b3f5c4f20159db9b41480afbe90d592/DearDough.md#odf-150).

- Execution: SEED-331#read-ci-history-at-a-glance (spent plan 609 recoverable at before-cleanup `33eb3f8cd99cb7e9131d072bf06576ef01cf3eaa`; first implementation `147fb83afa7f3e6a517862bb286bdb6e314f79cb`)
  - Timestamp: unknown (2026-11-13, slice 4 published about 16:00+08:00; CI failure reported shortly after)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.98 (checkout-bound installed `VERSION`)
  - Evidence: slice 4 `56dde3c` added `wallTimeReferenceOf` overloads so an explicit endpoint always returns a reference. Its consumer trace listed `server/ciFollowUpDecision.ts` as run through follow-up specs, and delivery formatting linted only changed files. CI run 43387096022 job `lint` failed `no-unnecessary-condition` at `ciFollowUpDecision.ts:29,32`; repair `45e6965` removed the now-dead guards.
  - Observed effect: one owned CI failure and repair publication; behavior proof of the consumer passed, its static check did not run.
  - Inference: a narrowed type reaches untouched callers' lint, which selective formatting skips; running the check-only full lint when a changed signature narrows would have caught it.

- Execution: SEED-358#close-launches-returned-to-the-backlog (spent plan 625; first implementation `fe871dfe5a9366fdedddd33e3794f67bb16130b3`)
  - Timestamp: unknown (2026-11-15, slice 2 acceptance before publication of `55d98f179`)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.99 (checkout-bound installed `VERSION`)
  - Evidence: the slice 2 return traced five e2e consumers of the Done reading and moved count wording (`e2e/sessions/agent-launch-attention*`, `sessions-sidebar`, `agent-completion-quiet`, `agent-terminal-done-reopen`, `e2e/review/recently-done-one-shot-review`) and left them unrun with "hosted CI covers them", although the brief required the changed surface's suites within focused time. The coordinator ran them before acceptance: 9 passed in 41.2 s.
  - Observed effect: no CI failure; the acceptance rule refusing a consumer left for CI held, at one extra coordinator run.
  - Inference: the implementer still defers traced consumers to CI under the released response; the coordinator's acceptance guard, not delegation, stopped it here.

- Execution: SEED-364#chart-ci-time-without-runner-waits (plan 629; first implementation `33717676c1a7af5cd9b53f91b6239fd8e86ccc21`)
  - Timestamp: 2026-11-15T09:29:06Z (slice 1 hosted CI failure completed)
  - Tool: Cursor
  - Open Dough release: 0.3.101 (checkout-bound installed `VERSION`)
  - Evidence: slice 1 return ran plan-named measure/compat/collection specs and dispositioned store consumers as unchanged via re-export; coordinator accepted without `landed-ci-scope-*`. CI run 43698671685 failed `landed-ci-scope-proof-lifecycle` (extra `actions-workflow`) and `landed-ci-scope-retained-window` (kept `timeWithoutRunnerWaits`); repair `4c148b732` updated those expectations. Slice 4 `ef78f762a` left `ci-history-reader-compatibility` (`wallTimeMs`→`timeMs`), `intent-ci-status-wall-time` (always-shown measure chart label), and the same scope lifecycle request set for CI; run 43705198875 failed; repair `ea5742187`.
  - Observed effect: two owned CI failures and repair publications; final CI succeeded on `ea5742187`. Intent Coverage Caught key example 1 (no follow-up).
  - Inference: collection and history-contract changes reached scope and Intent status assertion suites outside the focused selection; re-export and plan-named proof did not force those consumers before publish.

- Execution: SEED-372#see-dashboard-connection-status-on-return (first implementation `1fc77eab2eee607e85106a7ecd6942a517aa3c4c`)
  - Timestamp: unknown (2026-11-15 execution; exact event time not retained)
  - Tool: Codex
  - Open Dough release: unknown (checkout-bound installed guidance at established claim `c124365d015aec64b5186160980db9205b11955a`)
  - Evidence: launch `4932fa52-2d2b-4f2a-b439-2a21bf998478`; `1fc77eab2` added an empty one-pixel connection-status span. The accepted trace covered status/live-region, header and Sessions assertions but excluded an indirect frontend layout consumer. CI run `43705938729/1` failed `agent-launch-story-card-noted-start.spec.ts:68` with `not read whole: ["SPAN: "]`; `pageLayout.ts` only exempts hidden elements with nonempty text. Repair `70fb3664d` supplied the existing label as text. The exact frontend case failed before and passed after, and six streaming cases passed after.
  - Observed effect: one CI defect, a pause/stash/restore cycle and an additional repair publication after slice 1 had been accepted.
  - Inference: tracing matched the new accessible status but missed a whole-page layout assertion reached through an unchanged frontend rendering entry. This was an acceptance gap, not infrastructure; repaired before closure.

<a id="evidence-2026-12-07-open-dough-odf-150"></a>

### Open Dough / ODF-150 — Implementation proof misses indirect consumers — retained 2026-12-07

[Original source](https://github.com/terryyin/open-dough/blob/a84fa3d4dfe0beaf819f0e621029557c0b09e39d/DearDough.md#L10).

**Source mapping.** Open Dough / ODF-150 (source heading already adopted; no alias needed). New executions recorded after the 2026-11-30 cycle: the twenty rows at [lines 14–33](https://github.com/terryyin/open-dough/blob/a84fa3d4dfe0beaf819f0e621029557c0b09e39d/DearDough.md#L14-L33), with the plan 902, SEED-366 plan 916 and SEED-430 plan 916 detail recovered from earlier source revisions ([plan 902](https://github.com/terryyin/open-dough/blob/74581b27f61b8d833d000343d148a1f96c9dc65c/DearDough.md#L21), [SEED-366 plan 916](https://github.com/terryyin/open-dough/blob/da488d0a63742a13724342ba9ac1e5c7685b5d15/DearDough.md#L58), [SEED-430 plan 916](https://github.com/terryyin/open-dough/blob/556a437b603c387b1034e18da687907c1a0b83b7/DearDough.md#L28)), plus four executions recorded and later removed from the source before this cycle (below). Category: Concrete defect.

#### Occurrences

- Execution: SEED-464#verify-release-selection-and-one-complete-update (plan 989, first implementation `b140e214d`); 2026-12-05T14:14:42Z (failed CI step), Codex, release 0.3.122 (checkout-bound installed guidance at Take `f032f71df`). Slice 1 added two selection .mjs modules; seven focused files and typecheck passed but [CI run 47528738187/1](https://github.com/terryyin/open-dough/actions/runs/47528738187) failed the four native fixture identity families (eight missing-input diagnostics). Slice 2 paused while `af85de4c7` dynamically discovered installer modules; focused before/after identity proof passed, then the landed siblings' broader input discovery subsumed it. Observed effect: one red CI, owned pause/stash/repair and focused renewal. Inference: changed-effect proof for new shipped installer modules should include indirect fixture input identities, not just release/install callers; existing sibling recurrences corroborate.
- Execution: SEED-464#verify-native-guidance-from-session-evidence (plan 983, first implementation `8bd4bca20`); timestamp unknown (2026-12-05/06, slices 3 and 8), Codex, guidance provenance checkout VERSION 0.3.122 (installed exact release unknown). Focused observer/watch and static proofs passed but two indirect whole-tree guards were not selected before delivery: native-stream-replay shape-writer guard in run 47533881992 and native-assessor-counterexample-guard in run 47542889749. Both exact reds reproduced and repaired (`a550544ef`, `b025b4edb`), preserving guard checks. Effect: two CI repairs, one mid-slice pause. The second was a real retained workflow, not a single-signal reject; extracting the runner's actual persisted assessment gave a direct observable boundary.
- Execution: SEED-464#verify-update-decisions-against-recorded-baselines (plan 986, first implementation `b67927dee`); 2026-12-05T14:13:03Z (failed CI step), Claude Code, claude-opus-5-5, release 0.3.122. Slice 1 added `open-dough-update-decision*.mjs` under `Distribution/src/install/`; its focused proof (lint, typecheck, all 30 installation files) passed, but CI run 47528687010 failed `Distribution/evaluation/tests/git-publication/git-publication-fixture-identity.sh`, which requires every tracked install file in the installer evidence identity's import closure. Effect: one repair increment (`b9ae85bdd`) and one red branch run. Inference: neither plan nor brief named the evaluation identity as a consumer of new install modules; the repair brief for later slices did, and none recurred.
- Execution: SEED-457#correct-stalled-cards-reads-and-history-reader-seams (plan 977, first implementation `7c9792863`); 2026-12-04T15:09:23Z (failed CI step start), Claude Code, claude-opus-5-5, release 0.3.120. Slice 1 added an optional `signal` to the shared `dashboard/src/localSettingRequest.ts` and always set it in the fetch init; the brief named consumer specs or typecheck as changed-effect proof, and the implementer chose the typecheck only. `system-settings-page-sources.spec.ts` asserts each caller's exact request settings, so [hosted dashboard-frontend](https://github.com/terryyin/open-dough/actions/runs/47361571352) failed 2 cases on `signal: null` at slice 1 and again at slice 2; repair `f3d79d404` sends a signal only when given. Cost: one repair agent (about 6 minutes, whole frontend group rerun) and two red runs.
- Execution: SEED-405#introduce-cucumber-to-e2e-test (plan 972, first implementation `8485c79bb`); 2026-12-04T01:26:56Z (failed CI step), Claude Code, claude-opus-5-5, release 0.3.119 (installed guidance at Take `7158309bd`). Slice 1 made loading `e2e/playwright.config.ts` run bddgen; its planned shared-path gate ran full E2E, dashboard backend and frontend but not the Distribution tests that copy that config into a scratch checkout (`local-test-suite-checkout.mjs`). [Distribution Tests (2/3)](https://github.com/terryyin/open-dough/actions/runs/47242320136) failed two local-suite cases; repair `b95abf0ff` kept bddgen's config load to feature declaration. Effect: one red CI run, one diagnosis round and a repair publication.
- Execution: SEED-459#simplify-dashboard-story-and-session-cards (plan 955, first implementation `2a0057c9`); 2026-12-03T07:33:07Z (failed run completed), Claude Code, claude-opus-5-5, release 0.3.117. Removal slices 5 and 6 picked e2e readers by searching for removed control and field names (`Session details`, `shownWorkspace`, `Copy resume`), not for the facts those controls displayed (session id, launch words). Slice 5 reached 14.9 active minutes and ran a diagnosis round on about 35 missed readers. After slice 6, [CI run 47057577817](https://github.com/terryyin/open-dough/actions/runs/47057577817) failed 4 e2e cases: a shared support module (`startProgressPage.ts`), a raw id inside a column region, and a template-literal id. Repair `c2f564cd` fixed them. Cost: two CI pause, stash and repair cycles (with `37f93dcd`).
- Execution: SEED-413#shared-github-reads-and-revision-stream-via-vitest (plan 936, first implementation `00c1a79ab`); 2026-12-01T14:27:41Z (failed CI step), Claude Code, claude-opus-5-5, release 0.3.117. Slice 6 `e3cec9d2b` regrouped the preview stream case into a new describe and changed its title; the repair brief asked for a consumer trace only for shared helpers, and `Distribution/tests/test-runner/dashboard-concurrent-runs.sh` selects and asserts that exact title. [Distribution Tests (3/3)](https://github.com/terryyin/open-dough/actions/runs/46666975022) failed with "No tests found"; `a43016459` restored the title.
- Execution: SEED-336#stream-session-status (plan 925, first implementation `dba6ab1d1`). At 2026-12-01T09:35:31.756Z in Codex (gpt-6.2-sol, modified guidance at `d1500fde5`, base 0.3.117), the slice 3 trace treated the mounted refused-admission retry as reused proof without exercising its newer attempt counter. [Hosted frontend CI](https://github.com/terryyin/open-dough/actions/runs/46617498758/job/142538300365) observed only the initial wait. The exact failure replayed locally. Repair `73c4da7f1` makes a new counter supersede only the failed wait's scheduled retry and proves both arrival orders.
- Execution: SEED-456#streamline-review-changes (plan 945, first implementation `0d4652aeb`); 2026-12-02T09:25:29Z (failed CI step), Claude Code, claude-opus-5-5, release 0.3.117. Slice 3 `b05fc7254` removed the title line beside a story's heading; its trace searched class and component names and ran 7 specs, but `intent-home-activation-scope.spec.ts` measures the heading's bottom against the files toggle by geometry alone. [Hosted frontend CI](https://github.com/terryyin/open-dough/actions/runs/46850578190) failed 2 cases (`121.03125` not < `121`); repair `2666897cf` restored the gap. Cost: one CI pause, stash and repair cycle.
- Execution: SEED-418#review-selected-sessions-together (plan 915, first implementation `3955741f5`); 2026-11-30, Claude Code, claude-opus-5-5, release 0.3.117: slice 2 added `together` to the review subject and proved it through handler-level backend specs and keyed mounted answers; the HTTP query adapters (`storyReviewRequest.ts`, `storyReviewFileRequest.ts`) refused it with 400 until slice 6's E2E reached them.
- Execution: SEED-434#browse-published-intent-from-local-git (plan 902, first implementation `15f74530777980b9815f40fe7564babd650f3b09`)
  - Timestamp: 2026-11-30T01:27:26.859Z
  - Tool: Codex
  - Open Dough release: 0.3.117 (checkout's installed dough-update version at Take)
  - Evidence: The slice 7 trace and scoped Dashboard suites did not exercise the native Distribution CI history parser. Its shared reachability import pulled in local Git storage. Both maintained native checks failed before assertions on a TypeScript parameter property. [Hosted Distribution job](https://github.com/terryyin/open-dough/actions/runs/46334628720/job/141572018936).
  - Observed effect: Branch completion required a separate repair and hosted rerun. Keeping the typed absence handling at the local file-at caller restored both native checks and 38 backend cases. [Passing repair run](https://github.com/terryyin/open-dough/actions/runs/46335947934).
- Execution: SEED-423#report-a-missing-exact-run-without-inferring-coverage (plan 953, first implementation `424d553`); 2026-12-03, Claude Code, claude-opus-5-5, release unknown (installed guidance). Slice 1's trace selected the comparison specs but missed `intent-ci-wall-time-history-provenance` and `-adapter`, which consume the same inferred skip through the history collector; the refactor pass found both failing before delivery. Slice 3's trace (186 Distribution files) did not reach the substitute `git-publication-native-owned-context.sh` evaluation, whose closure waited for the retired `not_required` record; [Distribution Tests (3/3)](https://github.com/terryyin/open-dough/actions/runs/47012769997) failed and repair `8e15222` gave the closure its own run. Cost: one extra implementer round and one CI pause, stash and repair cycle.
- Execution: SEED-430#resume-cold-review-from-shared-check (plan 911, first implementation `6a705151b`); 2026-11-30, Claude Code, claude-opus-5-5, release unknown. Slice 9's implementer returned backend-green work with its reached E2E consumers (`e2e/review/story-review-initial-sync`, `story-review-offline`) unrun; the coordinator ran them (`s9-e2e-coord`) and both failed, leading to two developer decisions and a resplit. Slice 3's first replay silently selected no Playwright observation spec until the proof record was read.
- Execution: SEED-366#tell-the-developer-why-an-automatic-start-was-held (plan 916, first implementation `d54769a25`)
  - Timestamp: 2026-11-30T15:02:51Z (failed CI run end)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.117 (installed `.claude/skills` at update `5b3e649ff`, unchanged through the execution)
  - Evidence: slice 4 `12ab03ed0` added a banner Messages control. Its consumer trace selected mounted and backend consumers but not the E2E suites that count banner buttons through the shared helpers `snapshotDependentControls` and `expectSnapshotButtons`. CI run 46444468972 failed 25 E2E tests across 2 shards; `81995893e` repaired both helpers. An Intent Coverage check at `cd9dd089e` on the narrowed `snapshotDependentControls` was Caught.
  - Observed effect: one red branch run and a repair commit before slice 5.
- Execution: SEED-430#run-cold-initial-sync-on-shared-check (plan 916, first implementation `5c0ba7969`). Timestamp 2026-11-30T23:26:21Z. Tool Codex. Open Dough release unknown.
  - Evidence: Authored lint and the focused Review and Board suites passed. The native Node loader rejected the new `GitFailure` parameter property before tests could exercise the affected readers. [Hosted backend job](https://github.com/terryyin/open-dough/actions/runs/46536421119/job/142263434234).
  - Observed effect: Slice 2 paused while `c7a3c34c2` restored native loading. The native shard, Distribution checks and Usage browser replay passed before slice 2 resumed.
- Execution: SEED-435#read-published-ci-inputs-from-local-git (plan 905, first implementation `514e91cc6`); 2026-12-01T00:53Z (failed CI run start), Claude Code, claude-opus-5-5, release 0.3.117. Slice 2 `90d9092a8` traced by request names (`commit-list`, `judgmentCalls`); CI run 46548778887 failed `e2e/intent/intent-file-purpose-proof.spec.ts`, which asserted the retired listing's subject in rendered status text (repaired `88923299c`). The 36 Distribution tests importing `dashboard/server` entered no slice trace until the coordinator found them at slice 7 from an unrelated CI log; they passed. After the miss, whole `e2e/intent`/`e2e/launches` group runs per slice found no further consumer failures.
- Execution: SEED-337#read-only-the-history-the-dashboard-needs (plan 926, first implementation `35c9dbded`). Observed on 2026-12-01 in Codex with installed guidance release 0.3.117 at Take. The slice 4 trace listed `Distribution/tests/support/dashboard-ci-scope-history-read.test.mjs`, but the focused gate and acceptance left its direct client call untested. The old response fixture failed [Distribution Tests (2/3)](https://github.com/terryyin/open-dough/actions/runs/46621808812/job/142553201651). Slice 5 paused while `636fd431e` reproduced and repaired the case, then resumed.
- Execution: SEED-455#tidy-the-board-toolbar (plan 944, first implementation `3489dc026`); 2026-12-02T06:40Z (failed CI run 46826024711), Claude Code, claude-opus-5-5, release 0.3.117. Slice 4 `258d33b8e` left-justified Dashboard actions; its trace by component and class names (`selected-story-actions`, `dashboard-actions`, `separator`) never selected `launches/story-card-launch-offers.spec.ts:156`, whose noted Start tooltip then sat 0.445 in view. Slice 5 `556fb60a4` added a card Detail toggle; run 46828051126 failed `e2e/sessions/agent-launch-attention-taken.spec.ts:109` (card text read through `publishedFactsOf`) and `navigation/dashboard-header.spec.ts:43` (last card control 0.848 in view at 320×256), neither in its trace. Repaired by slice 6 `5afc577a0` and `57cdda1da`.
- Execution: SEED-457#shrink-the-sessions-overview-response (plan 950, first implementation `c6ac78f14`); failed CI run 46990139566 (failed steps at 2026-12-02T23:01:56Z), Claude Code, claude-opus-5-5, release 0.3.117. Slices 2–3 changed what `GET /__agent-launch` answers a capable held-revision read; the slice 3 trace searched `readMachineSessionsSince`, `snapshotOverviewReader` and `sessionsChangesHeader`, missing test observers that parse the raw body (`projectAddPage.ts`, `agent-launch-host-switch-fresh.spec.ts`). Nine e2e cases timed out in shards 1 and 6; repair `40c0c4b5c` added one shared answer reader.
- Execution: SEED-464#verify-payload-changes-between-small-releases (plan 987, first implementation `7b8730928`). Timestamp: unknown (2026-12-05 diagnostic received around 21:10 +08:00). Tool: Codex. Open Dough release: 0.3.121 at Take a84c33400. Evidence: slice 1 introduced an installer .mjs directly invoked by shell; 39 affected local jobs passed but omitted native Git-publication fixture identity. [CI run 47522626652/1](https://github.com/terryyin/open-dough/actions/runs/47522626652) failed all four family identity assertions naming the new input. Diagnosis reproduced exact red; repair at 14c186318 enumerates all tracked installer modules and closure, with actual future-module/missing-companion evidence. Observed effect: one red CI, slice 2 pause/stash and repair, then renewed 43-file proof on sibling integration. Inference: trace indirect fixture provenance consumers of newly shipped modules, not only installer execution/import tests; subsequent slices included this identity gate.

#### Occurrences recorded after 2026-11-30 and removed from the source before this cycle

Recovered from [`8e13270c9` lines 39–59](https://github.com/terryyin/open-dough/blob/8e13270c932b722f0cf202447cc92838a51c3b24/DearDough.md#L39-L59) (plans 907, 900 and 904) and [`556a437b6` line 31](https://github.com/terryyin/open-dough/blob/556a437b603c387b1034e18da687907c1a0b83b7/DearDough.md#L31) (plan 612). The source's retention note says the plan 900 row "stays in the linked ODF-150 account", but only SEED-416 plan 900 was retained there; SEED-430 plan 900 is retained here for the first time.

- Execution: SEED-416#resume-the-selected-taken-story-from-the-toolbar (plan 907, first implementation `b6d0cc19c`)
  - Timestamp: 2026-11-30T09:05:51+08:00
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: unknown
  - Evidence: slice 4 (`b746ea1ab`) moved shared mounted page objects. Its local selection omitted `board-scroll-side-panel.spec.ts` and E2E `agent-launch-start-cursor.spec.ts`, and CI run 46332848242 failed on both (repaired in `ce02d0be4`). Slice 7's E2E selection omitted `agent-launch-start-taken.spec.ts`, which later caught a duplicate React key in the refactor pass.
  - Observed effect: the readers outside the trace were found only by CI and the refactor pass. Whole-group mounted runs after each shared-component change found none.
- Execution: SEED-430#move-remaining-review-opens-onto-shared-refresh (plan 900, first implementation `eed789723`)
  - Timestamp: 2026-11-30T00:38:40Z
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.117
  - Evidence: slice 6 `0bfdf19c6` changed `lastSyncedPublishedSessionSource`'s authority (tracking ref → last Board confirmation); its trace and refactor pass followed the rename, not the meaning, and missed `followUpFileAdmission.ts`; CI run 46329727414 e2e `intent-published-range-source.spec.ts` failed; repaired at `860253ce7`.
  - Observed effect: a follow-up launch admitted a record origin no longer published until CI caught it.
- Execution: SEED-416#start-the-selected-backlog-story-from-the-toolbar (plan 904, first implementation `b6198309d`)
  - Timestamp: 2026-11-30T02:19:28Z (first failed CI run)
  - Tool: Claude Code
  - Model: claude-opus-5-5
  - Open Dough release: 0.3.117 (installed `.claude/skills` at base `a77cccee0` unchanged since update `5b3e649ff`)
  - Evidence: each slice gate was a grep-built selection of direct page-object readers. CI then failed on slice 4 `089282669` (board-paging, board-scroll-side-panel measured from the banner after board-mount rendered the action row; run 46339470023), slice 5 `dde55bbfa` (a done-title read added a request seen by intent-bookmark-scope-label, intent-story-coverage and 5 recently-done E2E specs; run 46342542756), slice 6 `b08107b13` (read-failure's page-wide `snapshotButtons` count saw the row's Inspect; run 46349844888) and slice 8 `12f13f9ab` (board-reading-keys, board-paging:113; run 46362514397).
  - Observed effect: four repair rounds, each stashing and restoring in-flight slice work. The affected specs reached the change through a mount module, a page-wide count or a request count. Whole dashboard frontend group runs (about 2 minutes locally) caught such failures when used in slice 9.
- Execution: SEED-336#show-github-retry-on-the-dashboard (plan 612, first implementation `c874255239`).
  - Timestamp: unknown.
  - Tool: Codex. Model: gpt-6.2-sol. Open Dough release: 0.3.117 (checkout at Take).
  - Evidence: Slice 1 passed scoped Dashboard backend, frontend and E2E proof, omitting the native Distribution client-history test. Its stale expectation that the browser withholds live CI failed in [Distribution Tests (2/3)](https://github.com/terryyin/open-dough/actions/runs/46589526274/job/142443631989).
  - Observed effect: Slice 2 paused. Local reproduction matched the missing rejection, and `01fd246a0` verified the boundary's typed wait and both local history reads before slice 2 resumed.

<a id="evidence-2026-12-21-open-dough-odf-150"></a>

### Open Dough / ODF-150 — 4 further executions — retained 2026-12-21

[Original source](https://github.com/terryyin/open-dough/blob/75a69db9c941ca4ca90f57c26b0edd88602e8331/DearDough.md#L10).

Four further executions, all on guidance that contains the 2026-12-07 response. [Assessment](ODF-150.md#response-observation-2026-12-21).

- Execution: SEED-486#rename-cursor-to-graphbuild (plan 1016, first implementation `580359f60`). Timestamp: 2026-12-20T05:58:20Z. Tool: Cursor. Model: Grok 4.7. Open Dough release: modified; revision da65bf8cd; base 0.3.124. Evidence: CI 50588114065, 50592199510, 50593132648 and 50594892055, each dashboard-backend. agent-launch-cursor-model-admission.spec.ts expected "Grok Build reasoning effort must be one of low, medium, high, xhigh." The shared name already said GraphBuild. Slice 5 `746084784` updated that expectation; CI 50596583987 succeeded. Observed effect: slice 1's heading and composed-reader proof passed while this unchanged assertion failed on the next four published revisions.
- Execution: SEED-457#use-less-roaming-data-while-monitoring-sessions (plan 1013, first implementation `6c805566a`). Timestamp: 2026-12-20T03:23:57.0362528Z. Tool: Codex. Model: GPT-6. Open Dough release: 0.3.124 (installed at Take `7da5b3280`). Evidence: CI 50575314381/1 shards 2 and 5, repair `5b82985d9`. The 21 focused E2E cases missed two readers of the overview after Done. Both agent-completion-cursor and story-branch-retained-landing still expected a full report. Both failed locally, then passed when checked against the listed receipt and scoped report respectively.
- Execution: SEED-457#open-and-refresh-the-board-over-a-slow-connection (plan 1012, first implementation `b6d19c3c3`). Timestamp: unknown (2026-12-20). Tool: Codex. Model: GPT-6. Open Dough release: 0.3.123 (installed at Take `c945384fc`). Evidence: CI 50565268200/1, shards 2–4, and `6865a3f8f` diagnosis-deferred-views.md. Observed effect: 75 local browser cases and 232 mounted cases missed twelve journeys that froze time before opening a deferred view. Their imports succeeded while React’s delayed commit held the loading message. The repair removed that clock dependency.
- Execution: SEED-386#reorder-backlog-stories-in-the-dashboard (plan 1012, first implementation `28da7ae18`). Timestamp: unknown (2026-12-18). Tool: Codex. Model: GPT-6. Open Dough release: 0.3.123 (installed at Take `51f34561c`). Evidence: executable-proof.md calls for whole-container and role readers. Slice 1 passed 242 mounted cases but missed responsiveStart.ts and snapshotButtons.ts. Observed effect: CI 50199974868/1 exposed an enabled reorder handle during protected startup and stale control counts. Slice 2 paused for repair `0638fd99f`, verified with 64 browser cases.

<a id="evidence-2026-12-27-open-dough-odf-150"></a>

### Open Dough / ODF-150 — 5 further executions — retained 2026-12-27

[Original source](https://github.com/terryyin/open-dough/blob/f43ba6de37d5a26c002b7b0a060a6ada4dca205f/DearDough.md#L14).

**Source mapping.** Same identity. Five further executions; each miss failed in hosted CI on its own story branch and was repaired before it reached trunk. See the [decision](ODF-150.md#response-observation-2026-12-21).

- Execution: SEED-360#view-cursor-task-token-usage (plan 1012, first implementation `de949fe77`). Timestamp: unknown (2026-12-24, after slice 1 publication `de949fe77` at 20:44:47+08:00; coverage registered 20:45:25+08:00). Tool: Cursor. Model: grok-4.7. Open Dough release: 0.3.125 (repository VERSION at Take `dceab193`). Evidence: CI run 51587813105 failed dashboard-backend on `de949fe77`; repair `e1da32012`. Observed effect: slice 1 admitted host `cursor` and defaulted CLI import GraphBuild transcript roots; accepted proof ran retained-usage, recovered-tasks, token-index and cursor-retained-usage, and `earlier-store-conversion.spec.ts` failed only in CI because its CLI import gained a missing GraphBuild root gap. Inference: a search for CLI import consumers of the new default roots would have named that spec.
- Execution: SEED-497#offer-to-refresh-an-outdated-dashboard (plan 1012, first implementation `5bb16e6c9`). Timestamp: unknown (2026-12-22, between 08:59Z and 09:05Z). Tool: Claude Code. Model: claude-opus-5-6. Open Dough release: 0.3.125 (repository VERSION at Take `1290926ad`). Evidence: CI run 51016612101 failed dashboard-frontend on `6ce225306`; repair `91ca7fa54`, and the next revision `c8a16c829` passed run 51018121882. Observed effect: slice 2 added a reload action to the page's reads; `unread-page-reads.spec.ts` walks every member of those reads and accepts only refusals ending in read or attach, and the slice's local proof ran the navigation folder and named neighbours, so only CI caught it. Inference: a search for readers of the changed `PageReads` support would have named that spec.
- Execution: SEED-339#run-tasks-with-claude-code-in-the-cloud (plan 1010, first implementation `08c7fd2ed`). Timestamp: 2026-12-20T16:24:56+08:00. Tool: Claude Code. Model: claude-opus-5-5. Open Dough release: 0.3.124 (repository VERSION at Take `cfb66f08b`). Evidence: CI run 50601695009 failed dashboard-backend on `22898e5b0`; repair `d0bbf39c7` passed. Observed effect: slice 7 changed a session's access answer from a word to an object; its focused proof ran the specs it edited, and `agent-launch-codex-open-polling.spec.ts`, which still compared the answer with the old word, failed only in CI. Inference: a search for readers of the changed answer would have named that spec.
- Execution: SEED-494#open-the-board-without-downloading-every-done-session (plan 1021, first implementation `f670fd9e8`). Timestamp: 2026-12-20T12:09:34Z. Tool: Claude Code. Model: claude-opus-5-5. Open Dough release: 0.3.124 (repository VERSION at Take `c5e5f99f5`; skills unchanged during execution). Evidence: CI run 50622516982 failed Distribution Shell Tests `git-publication-fixture-identity.sh` and `native-evidence-identity.sh` on `f670fd9e8`; repair `ed4ad2553`. Observed effect: slice 1's refactor pass made a MakeMe builder import dashboard source at run time, pulling it into the native evidence import closure; its rerun proof covered dashboard suites only, so only hosted CI caught it. Inference: proof selection missed the shell tests that copy the builder's import closure.
- Execution: SEED-339#run-tasks-on-cursor-cloud-agents (plan 1014, first implementation `122553345`). Timestamp: 2026-12-21T10:59:34Z. Tool: Cursor. Model: grok-4.7. Open Dough release: 0.3.125 (repository VERSION at failed revision `0b2663eb5`; Take `0b5c311ae` was 0.3.124). Evidence: CI run 50785006589 failed e2e shards 1/6 and 6/6 (jobs 156720768198 and 156720767688) on `0b2663eb5`; repair `7991d999c` passed run 50917596138. Observed effect: slice 1's Grok Build settings reused OpenAI's page-level "Save API key", "Remove API key", and a status containing "API key:"; focused proof stayed in the Grok region, so only hosted CI caught the duplicate locators. Inference: proof selection missed the OpenAI e2e that finds controls by those shared names.
