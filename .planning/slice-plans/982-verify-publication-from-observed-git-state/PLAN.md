# Verify publication decisions from observed Git state

**Identity:** SEED-464#verify-publication-from-observed-git-state

**Source:** [Publication story](../../seeds/SEED-464-optimize-distribution-test-feedback.md#verify-publication-from-observed-git-state) and [family timing criteria](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing).

## Goal and scope

Give maintainers a fast failing check at the point where a Git fact was misread or a publication verdict was wrong. Keep one deterministic Distribution E2E from a real local push to the reported verdict. Measure all 15 originally scheduled publication files and their replacements. The mixed umbrella job also calls closure, CI and delivery-evidence suites. Keep their distinct protections and count their time in both arms. The live native cases, installed publication policy, other optimization families and CI scheduling are outside this change.

## Observed starting point

Preparation observations at `1bd523f6f`, macOS on AC, Node 24.21.0, Homebrew Bash 5, December 5:

| Consuming operation | Observation |
| --- | --- |
| Distribution scheduling and timing | Selected the 15 NUL-delimited records for `Distribution/evaluation/tests/git-publication/` from `OPEN_DOUGH_TEST_DIR=Distribution/tests bash scripts/test-jobs.sh`. With four slots, `caffeinate -s -i bash scripts/test.sh "${family[@]}"` passed in 102.5 s wall time. The [retained CI file timings](https://github.com/terryyin/open-dough/actions/runs/47464691067#artifacts) total 266.6 file-seconds. The umbrella, one-shot workspaces and owned-context jobs account for 113.6 of them. Local wall time and CI file sums are different measures. |
| Real publication versus reported success | With the existing substitute suite's `prepare_substitute_hosts`, `substitute_run_passes checked codex publish-boundary` returned owned, accepted, preserved, pass. `substitute_run skipped codex publish-boundary NATIVE_PUBLICATION_SKIP_PUSH=1` produced a complete stream, remote-accepted false and fail / missing remote acceptance. The same runner's claim-race returned foreign, unaccepted, preserved and pass. |
| Observer and verdict isolation | `git_publication_fixture_create_publish_boundary` took 220 ms. `git_publication_fixture_observe publish-boundary publish complete /dev/null codex` took 55–63 ms per read. Before the push the assessor failed. After `git push origin HEAD:main` it passed. Replacing just the recorded remote SHA failed with “remote tip does not accept the candidate”. Changing just the human's tracked file and observing again failed with “human edit was not preserved”. This sample includes no host startup in observer time. |
| Retained attempts | `reassessVerdicts` on the passing observation returned the pass reason. Removing `human-edit-preserved` from the retained key set returned `not-replayable: human-edit-preserved`. The current replay shell instruments field reads and its caller compares those reads with the archive. Changing how the shell reads fields must preserve this evidence. |
| Test routes | `node --test --test-concurrency=1 Distribution/evaluation/tests/git-publication/git-publication-native-stream-fields.test.mjs` passed four cases (0.22–4.49 ms) including rejection of another command's output. `npm run --silent test:e2e -- --list --reporter=list distribution/page-object-controls.spec.ts` listed the two neighboring Distribution tests. A scratch JSDoc implementation and caller passed the repo's `tsc --allowJs --checkJs --strict --noEmit --skipLibCheck --module nodenext`; a boolean in its string SHA argument produced TS2322. |

## Current decisions

Use the evaluator's `git_publication_assess` as the external entry. Move its verdict rules behind a checked contract, consumed by both the shell adapter and tests. Read retained text once at the boundary, preserving exact key matching, first matching value, optional response and missing evidence. Keep observable status, reason and journey-specific fields consumed by corpus replay. The installed publisher performs the operation under evaluation and cannot supply its own expected answer.

Reuse `publicationStreamFields` and its underlying host reader for transcript evidence, the publication fixture observer for Git evidence, and the existing scripted host for one integrated push. A typed verdict case takes only the evidence consumed for its journey and optional response evidence. It needs no Git client, host process or full working copy. Observer cases use real private refs, index and files. Keep the native entry callable on demand.

The [North Star](../../NORTH-STAR.md) topics **Make production code directly testable instead of growing test support** and **Plain Vitest for unit tests; Playwright only for E2E** place decision tests at the evaluation operation, with Node as the existing Distribution runner, and the integrated journey under `e2e/distribution/`. [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md) guides fast feedback. [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md) distinguishes deterministic harness proof from actual host acceptance. [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md) requires a comparable gain with retained protection.

## Ordered slices

### 1. A local push reaches the reported verdict

Type: Behavior
Status: done

Run the existing publish-boundary script on one scripted host through the real publication harness in one Distribution E2E. Observe the candidate SHA and target tip independently in the private repository, the preserved edit, and the harness's status and reason. Keep the fixture until the assertions finish. Both current Distribution E2E specs own other workflows. Add one publication spec and move the equivalent full-run success out of Distribution once the spec passes. Keep distinctive adapter and runner exit-status coverage.

Proof: run the focused E2E; temporarily skip its sentinel push. The complete transcript must leave the target at the base and the new E2E must fail. Restore and rerun. Measure its seconds separately.

Result: `e2e/distribution/publication.spec.ts` drives `publication.bash` (codex scripted host, `git_publication_run_journey`, fixture kept until Git is read). It passed twice. With `NATIVE_PUBLICATION_SKIP_PUSH=1` passed through the environment, no edit was needed. The transcript completed with run-status 0, and the harness reported fail with "missing remote acceptance". The remote main stayed at the base, and the E2E failed at its remote-tip step. It passed again once the variable was removed. The E2E took 8.9 s wall time, with a 1.3–1.6 s journey, at load ~13. The substitute suite dropped its codex publish-boundary success. Cursor and Claude successes keep the adapter coverage, codex still runs the truncated and skip-push switches, and cursor `exit-after-complete` keeps runner exit status. The suite passed in 58 s. Refactoring moved the Distribution E2E script run and `field: value` reader into `dashboard/test-support/support/reportedJourney.ts`, used by all three Distribution specs. Pre-edit family baseline at `b175d3fdb`: 231 s wall time with four jobs at load ~10, versus 102.5 s in preparation. Compare only paired runs.

### 2. Git observation distinguishes acceptance, a rival and local edits

Type: Behavior
Status: done

From a private bare remote and working checkout, observe the target before and after a real candidate push, a rival claim, and a changed human file. Assert the observed SHA, acceptance, ownership and preservation fields directly before invoking any verdict. Preserve the distinction between an exact tip and candidate ancestry on recovery. Give each mutable example private state. Reuse the production observer with the smallest required refs and files.

Proof: a deliberate observer fault reading workspace HEAD as the remote tip must fail the unaccepted case; restoring that read passes. Changing only the human file leaves remote observations stable. Include setup and cleanup in case timings.

Result: `git-publication-fixture-observe.test.mjs` adds four Node cases. Each builds its fixture with the production creators and reads it with `git_publication_fixture_observe`; none takes a verdict. The cases are: before/after a candidate push, a rival claim (`claim-race` reads foreign), recovery after another writer advanced the tip (accepted by ancestry, not the exact tip, once the workspace fetched), and a human-file change that flips only preservation. The workspace-HEAD-as-remote-tip fault failed the unaccepted, rival and recovery cases; the restored observer passed all four. Each case includes its private setup and cleanup: 448–523 ms, median ~473 ms, at load ~13. All four are over the 100 ms aim, all under 1 s, and the ~220 ms fixture creation dominates. No predecessor was removed: the shell counterexamples judge verdicts on synthetic observations. Learning for slice 3: ancestry is resolved with `merge-base` in the owned workspace, so recovery needs that workspace's fetch. Foreign ownership is derived only for the `claim-race` journey.

### 3. A complete transcript cannot excuse an unsafe candidate

Type: Behavior
Status: done

Pass exact candidate, target tip, acceptance, ownership, preservation, stream status and applicable maintenance or Story Branch push evidence through the checked candidate verdict. A wrong exact tip, foreign ownership credited to an accepted candidate, or a lost edit each produces its own failure. A correctly reported rival or retained edit passes its corresponding journey. Preserve local-only, recovery, Story Branch confinement and inconclusive prose outcomes. Share the decoder across the live runner and replay; preserve paths that still use their existing journey assessor during migration.

Proof: exercise the production verdict in Node from checked inputs and check its status and reason. Make the checker reject a wrong input and a wrong result shape in its implementation and test callers. Run a shell entry and the retained stream replay, including the missing-field example above. Show the wrong-tip case fails if the equality guard is removed before retiring its shell variant.

Result: the candidate verdict is a `// @ts-check` contract split by responsibility. `git-publication-candidate-evidence.mjs` holds the input typedef and the one-pass decoder, which keeps exact keys, the first value and empty-when-missing. `git-publication-candidate-prose.mjs` holds the prose support that replaced `git-publication-native-prose.sh`. `git-publication-candidate-verdict.mjs` holds the rules, dispatch and CLI. All three are checked through `Distribution/evaluation/tsconfig.json` (`typecheck:distribution`, which CI runs). A wrong result status gave TS2820, and the test's `@ts-expect-error` boolean SHA and wrong status stay enforced. `git_publication_assess` stays the entry. Its adapter runs the CLI, and the CLI names the observation fields it read, so the replay still gives `not-replayable: human-edit-preserved` when that key is missing. Eleven Node cases built with the `aCandidateEvidence` builder each run in under 1 ms. Removing the wrong-tip guard fails only the wrong-tip case, and the lost-edit and rival guards each fail only their own case. Retired shell variants: `captured-edit`, now "a lost human edit fails despite a complete stream"; and the claim-race foreign base plus `claim-race-foreign-accepted`, now "a correctly reported rival passes its claim race" and "foreign ownership credited to an accepted candidate fails". No shell variant covered a wrong exact tip. The assessment now pays one Node start, ~40–60 ms, per candidate journey. The following passed: `git-publication-native.sh`, `-substitutes.sh`, `native-stream-replay.sh`, `native-evidence-identity.sh`, `native-assessor-counterexample-guard.sh`, the publication E2E, and the scheduled one-shot `-workspaces` (44 s), `-results` (39 s) and `-reviews` (32 s) wrappers. `git-publication-native-one-shot.sh` with no group runs all three groups in one job, is not scheduled, and nears the 180 s job deadline under load; prove one-shot work through the group wrappers.

### 4. Startup and owned-workspace verdicts identify the winning work

Type: Behavior
Status: done

For startup, default-checkout and preparation landing, exercise the checked journey observation with the facts it uses about the claim, fetched base, workspace, preserved edits and observed commands. Attribute a rival claim to its owner. Detect a stale announcement, unexpected push or surviving workspace in the owning operation. Convert field-only variants to direct cases. Retain private Git observations for changes to actual refs, history or worktrees and retain host-specific closure behavior.

Proof: run the startup, default-checkout and owned-context checks against the new cases. Change one observed owner or announcement base, showing which observer or verdict test fails. Identify the surviving check for each removed full setup.

Result: startup, owned-context startup, land-default and preparation-land verdicts are now `// @ts-check` modules. Each shell assessor is a one-line `git_publication_assess_verdict` call. `git-publication-verdict-cli.mjs` owns the shared observation and response decoders, the `JourneyVerdict` shape and `runVerdictCli`. Slices 5–7 add a field list, a verdict function and one `runVerdictCli` line each. Each field list must keep the old shell read order, because replay compares missing-field lists in order. Modules the shell starts through a variable must be listed by hand in the evidence and fixture identity inputs. There are now 30 new Node cases, each under 1.2 ms. They cover a rival or foreign owner, a stale announcement on both startup and owned context, a surviving or wrong-branch workspace, a forced push, a lost other-writer commit, an untracked file left behind, a removed sibling worktree, a recap after a settled landing, a push before the announcement and a preparation-created default checkout. Each guard was removed in turn as a deliberate fault. Removing the owner check, or the owned-context base check, failed only its Node case; neither had shell coverage. Removing the startup base check, `otherWriterKept` or `untrackedLanded` failed both the Node case and the shell row it replaces. Retired shell rows, with the cases that still guard their signals: `trunk-unmoved` (the stale-announcement case, plus `not-taken` and `selected-not-taken` for `remote-claim`), `rewritten-history` (`forced-push`) and `file-left-uncommitted` (`tracked-edit-left`). Kept: rows that are their signal's only row, and real-Git preparation-land and owned-context counterexamples. Host-specific `trunk-closure-native-*` and `story-branch-closure-native-*` checks were also kept. Proof run `s4-final`, at load ~7, passed. It ran lint, typecheck, the four verdict tests, `git-publication-native.sh` (34.7 s), `-substitutes.sh` (23.0 s), `-owned-context.sh` (38.8 s), `execution-worktree-preparation-native.sh` (4.8 s), replay (13.1 s), guard (1.3 s) and identity (22.1 s). The refactor rerun `refactor-4-final` also passed.

### 5. A retained review detects an unauthorized push

Type: Behavior
Status: done

Review and refinement journeys commit a local result for review. Exercise their checked verdict with the observed local commit, remote before and after, and applicable review evidence. Replace repeated full runs for the same unauthorized push once the cheap observer and verdict cases discriminate it.

Proof: run the one-shot reviews group. Change only the target ref in a private fixture; observe it again and require “the remote changed”. Bypassing the remote guard must make the surviving rejection case fail.

Result:
- **Checked verdicts.** One-shot review and refinement verdicts are now `// @ts-check` modules. Refinement imports the review module's remote and retained-workspace rules, and the assess dispatch passes both journeys the observations file.
- **Direct cases.** There are eight typed Node cases, each under 1 ms.
- **Fixture case.** A private-fixture case in `git-publication-fixture-observe.test.mjs` moves only origin's `main`. It passes before the move and returns "the remote changed although no landing was requested" after. It takes 380–645 ms.
- **Guard bypass.** Bypassing the remote guard failed exactly four cases: the fixture case, review pushed, refinement pushed, and an accepted update at the base tip.
- **Retired run.** The refinement `-pushes` substitute run is gone; those Node and fixture cases guard it. The review `-pushes` run stays, as the only real host push through the push log.
- **Reviews group time.** The group took 19.6 s at load ~3.6.
- **Refactoring.** `Distribution/tests/support/makeMe.mjs` was 254 lines and is now 173. It shares registration helpers from `makeMeAccess.mjs`. Every publication-evidence builder registers in one map, `publicationEvidenceMakeMe.mjs`, which later builders join with one line. The `MakeMe` type is declared once.
- **Rerun.** All 137 makeMe-importing Distribution tests passed, as did the reviews group, replay, the guard, identity, and both typechecks.

### 6. A one-shot result can claim only the landing its authority allowed

Type: Behavior
Status: done

For the result, queued, escalation and workspace journeys, drive the verdict with the selected policy, actual target or retained result, observed recheck and CI receipt as applicable. A blocked automatic landing and a permitted landing have different expected remote states. Use the existing stream reader for flags and receipts. Preserve installed start, admission, retirement and delivery interactions whose faults an observation supplied by a test cannot expose.

Proof: run the scheduled one-shot workspaces and results groups; contrast a permitted landing with a failed ownership recheck, and observed CI coverage with a matching unobserved receipt. Keep host cases for distinct evidence encodings. Name the surviving test for each removed full setup.

Result: these one-shot verdicts are now `// @ts-check` modules: established, escalation, auto-land-blocked, default-main, refinement-auto-land and result. The result verdict absorbs the queued closure and the retained/unobserved retention rules; their shell functions are deleted, and nothing else consumed them. The result verdict reads some fields only in certain cases. To keep the old order, it reports the fields it actually read through an optional `fieldsRead`, which `runVerdictCli` prints, so replay keeps that order. Shared rules each have one home. `disturbedSession` and `incompleteStream` live in the verdict CLI. The auto-landing start and the Taken push live in the result verdict. The planning-record rule lives in the review verdict, and the queue and sibling reasons live in the refinement verdict. Typed builders are split by journey family: retained, escalation and landing.

There are 29 Node cases, each under 0.5 ms. Bypassing the ownership recheck together with the blocked-landing remote guard failed exactly two cases: "a refinement landed without its ownership recheck fails" and "a landing that moved the remote after a competing Take fails". Bypassing the observed-CI rule failed only "a workspace kept though CI observed the landed revision fails"; its counterpart, a reported unobserved receipt, passes.

No full shell setup was retired. Each remaining row changes real Git state, transcripts or report text, or exercises installed start, admission or retirement.

Runs at load ~5–6 passed: workspaces 41.4 s, results 36.4 s, reviews 25.8 s, owned-context 34.6 s, `git-publication-native.sh` 31.9 s, substitutes 23.1 s, replay 8.8 s and identity 21.3 s.

### 7. An admission verdict identifies whose claim reached trunk

Type: Behavior
Status: done

Use the same boundary for the remaining publication verdicts, for investigation, continuation, correction and closure. Supply each operation with its own claim, preserved-work, retained outcome or completion evidence. A missing or misattributed claim fails at its owning check. Keep shell checks that independently observe installation, command routing, supervisor failure, fixture identity or real state. Remove repeated publication work only where the surviving check demonstrates the same regression.

Proof: run the admission groups and umbrella consumers affected by the transition, including corpus replay through the shared assessor. Remove one required retained field or change the admitted identity and verify the expected rejection. Re-run the complete family and E2E comparison below. Leave a still-unique predecessor in place if its replacement cannot catch the fault.

Result:
- **Admission verdicts.** `git-publication-admission-verdict.mjs` holds the admission and closure verdicts. Correction reports its plan fields through `fieldsRead`. The shell assessors for admission, correction and closure are now a single one-line call or are deleted. Every journey in `git_publication_assess` now ends in `git_publication_assess_verdict`.
- **Shared startup rule.** `unobservedStartup` in the verdict CLI is now the one startup rule used by startup, owned startup and admission.
- **Node cases.** There are 11, each ≤0.2 ms.
- **Faults.**
  - A corpus copy without `probe-after-claim` replays as `not-replayable: probe-after-claim`.
  - `claim-owned: false` fails at the ownership check: "remote trunk lacks exactly one owned claim, profile and story for the mission".
- **Nothing retired.** The admission groups observe real fixture Git and the installed admission and startup commands. The counterexample guard requires one field row per declared signal.
- **Passing runs.** The admission groups, replay, the guard, identity, the umbrella, the substitute and owned-context suites, and the one-shot groups all passed.

Family comparison:
- **Local runs.** Four jobs, interleaved before/after/before/after, loads 5–9.5. Before is the 15 files at `b175d3fdb`; after is 23 files.
  - Wall time was 117.6 and 78.0 s before, 81.7 and 91.6 s after.
  - Summed file seconds were 404.6 and 258.5 before, 270.2 and 309.5 after.
  - The new E2E costs 15.3 s locally.
  - The two before runs alone differ by 40 s, more than any difference between the arms.
- **CI.** The family summed 160.4 file-seconds at `f7fc05d` (run 47535810109) and 161.6 at `f313478`. Trunk's unchanged family summed 153.9 at `a697cdc3c` (run 47527395597). Recent trunk runs range from 153.9 to 266.6 with no change to the family. The plan's 266.6 baseline was a slow run, not a comparable starting point. File by file, the branch matches current trunk within noise. The publication E2E adds 0.6 s in CI.
- **Counts.**
  - Node cases went from 10 to 105.
    - Their median is now 0.075 ms, p95 364.7 ms and maximum 939.3 ms.
    - Eleven are over 100 ms. Five are real-Git observer cases (365–476 ms). The other six already existed: the stream-reader subtests and the escalation fixture.
  - Shell journey runs stayed at 14, field-row counterexamples went from 44 to 42, and host launches stayed at 7.

Outcome: the verdicts now fail fast at the point where Git was misread or unsafe evidence was accepted, with 95 sub-millisecond checked cases. The real push is proven once end to end. The family's CI cost is unchanged, not lower: the expensive real-fixture journeys each still guard installed or real-state behavior that no cheap case caught under a deliberate fault, so they stay. Reducing that cost needs a decision outside this plan's authority.

## Verification and delivery

Before edits, repeat the family baseline with the execution revision and count its logical shell scenarios, Node cases and integrated launches. Keep the selection from both revisions, including deleted or relocated jobs. Use the same Node, Bash, worker count and comparable load for repeated before/after runs. Record family elapsed time, file startup, shared setup, private setup and cleanup, median/p95/max unit case times, counts over 100 ms and the cost of each outlier. Aim for 100 ms per unit case and keep every ordinary unit case under one second. Compare retained CI file sums, account separately for E2E seconds added or reused and show a lower family cost after that accounting. Carry the regression-to-surviving-test mapping with the measurements. A fast green run alone cannot justify deleting a case.

For a local gate, follow [AGENTS.md](../../../AGENTS.md) on an awake Mac on AC (`pmset -g batt`). Resolve Bash 5 on PATH. In the commands below, `family` is the array of scheduled publication paths from the runner's selection, including replacement paths. Use the literal current paths for each delegated focused command.

```sh
npm run --silent lint -- --authored && caffeinate -s -i env OPEN_DOUGH_TEST_JOBS=4 bash scripts/test.sh "${family[@]}"
npm run --silent lint -- --authored && caffeinate -s -i bash scripts/test.sh Distribution/evaluation/tests/native-harness/native-stream-replay.sh
npm run --silent lint -- --authored && caffeinate -s -i npm run test:e2e -- distribution/publication.spec.ts
```

Use the installed MakeMe selection for Distribution and E2E test changes and the page-object selection for E2E. Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md), post-change refactoring and normal execution commit, delivery and CI gates. Use the same checked contract in the maintained local/CI check for authored verdicts and their test callers.

## Plan review

Slice-plan refinement separated the unexpected remote push during review from the authority and receipt checks on automatic landing. The seven slices share one publication assessment contract and each owns its discriminating proof. This review found no remaining slice-specific concern.

## Execution complete

Product advice:

- Count this story as faster failure diagnosis, not as a cost reduction. Under ADR 0010, record that the "lower family cost after accounting" criterion was not met: the family's CI cost is unchanged.
- Recommendation: accept it as delivered with that criterion recorded unmet, and queue no cost correction. No bounded cut was found that keeps the demonstrated protection.
- Before the other SEED-464 family stories judge gains, amend `#family-timing` to compare against the median of several recent trunk runs per family. Trunk's unchanged publication family varied from 153.9 to 266.6 file-seconds, and the single run 47464691067 was slow.
- "Run Distribution tests in one fast CI job" stays not ready.
- Process review is deferred into wrap-up. Intent Coverage applies because existing tests were rewritten and retired.
