# Prove routed-origin CI reads and session start origins in Node Vitest

**Identity:** SEED-413#routed-origin-ci-and-start-origins-via-vitest
**Source:** [Refined story](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#routed-origin-ci-and-start-origins-via-vitest)

## Goal and scope

Give maintainers Node Vitest feedback for the 19 cases in the 11 legacy specs
named by the story. Preserve the existing observations of routed Git and CI
evidence, native landing handoffs, and isolated installed origins. The
[runner cutover](../934-run-the-entire-dashboard-backend-unit-suite-on-vitest/PLAN.md)
owns harness retirement. Other SEED-413 families and
[released-installation provenance](../894-prove-working-tree-origins-hold-no-release/PLAN.md)
have their own plans.

## Architecture and proof choices

- [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  Keep the authenticated read's `ProjectRefresh` and the verified Review
  repository as the owners of origin state. Explicitly require that refresh
  in follow-up admission, with its caller still owning its lifetime.
- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
  The production status, comparison, and history dispatch in
  `performedRead.ts` supplies the shared refresh and Review paths the
  cases observe. Keep those witnesses on the local HTTP boundary using
  `startDashboardServer` in boundary mode, the existing real Git data,
  and the GitHub Answers fixture. `publishCommittedOrigin` already
  accepts `FakeGitHub` directly. Reuse the declared history, Git helpers
  and Actions data, removing the backend's dependency on the page-based
  fixture setup. Existing E2E callers own their page setup.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Use the installed scripts and real Git for native Start. Substitute only
  Codex and Cursor vendor transports, using the existing fakes. Existing
  `startOrigin` and `startRunArtifacts` reach the fixture's real preparation
  and cleanup without spawning a nested browser runner. Add no wrapper to
  test support. Keep fixtures and assertions separately readable.
- [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  calls for fast feedback and direct domain mapping.
  [ADR 0008, Project Dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps the published and machine-local evidence boundaries distinct.
  [ADR 0010, Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
  grounds the comparison in retained proof, matched runner time, and fixture cost.

## Observed premises and baseline

On 1 December 2026, the preparation workspace was at `0e8e32d6fc`. Trunk
recount via `git ls-tree` and the runner's `--list` selected 19 Chromium cases
in 11 specs and three Node cases in the reference spec. Node 24.21.0 on
macOS on AC, one worker, isolated Git and fake vendor services. The combined
proof record was strictly passed for all 22 cases in 84.445 s elapsed, with
55.207 s of Chromium attempts and 3.086 s of Node attempts. The equivalent
reverted all-Node run passed all 22 strictly in 54.970 s elapsed and 46.466 s
of attempts. These are planning observations under changing host load.
Measure the final migration using the same roster before judging the gain.

```sh
selection='(intent/(intent-ci-status-(shared-refresh|story-branch)|ci-comparison-mounted-(review|taken-branch)|ci-history-mounted-review)|launches/(agent-launch-start-session-(handoff-cursor|landing-policy)|start-origin-(default|demand|isolation|private))|review/shared-origin-trunk-required-branch)\.spec\.ts$'
proof_dir=$(mktemp -d "${TMPDIR:-/tmp}/routed-start-proof.XXXXXX")
OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD="$proof_dir/proof.json" \
  OPEN_DOUGH_DASHBOARD_BACKEND_TIMES="$proof_dir/times.txt" \
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  caffeinate -s -i npm run --silent test:dashboard:backend -- "$selection" --workers=1
```

- **Routed reads.** A reverted Node run used the same command and the real
  mounted authenticated route, replacing runner and page fixture setup with
  explicit boundary mode and the same committed origin served to fake GitHub.
  The cases reached the held probe/fetch, exact run and attempt, changed claim
  refusal, and offline retained order through the mounted operation. With
  Review removed from the history dispatch in a separate scratch run of
  `intent/ci-history-mounted-review\.spec\.ts$`, the expected earlier sample
  was excluded and the sample count fell from one to zero.
- **Start handoff.** The same Node run served the real launch boundary and
  installed scripts over private origins with fake native transports.
  All five cases reached their CLI or hook, including successful managed
  delivery, the wrong checkout and conversation refusals, and receipt and
  deletion handling. A separate process for the synchronous delivery case
  kept the HTTP receiver available. An earlier run charged setup to the
  default 5 s test body and timed out in the first Codex case. The same
  runner with `launches/agent-launch-start-session-landing-policy\.spec\.ts$`
  passed all four after moving origin and server setup into `beforeEach`,
  under the default test and hook timeouts.
- **Private origins.** The same Node run exercised direct `startOrigin`,
  including current source, private object writes and cleanup. The demand
  case kept the actual `startRunArtifacts` owner with real Git, a private
  failing clone and an independent completed Claude layout. Resolving real
  Git before inserting the shim allowed it to pass at the default timeout.
  A nested Playwright run in the first scratch pass exceeded that timeout.
- **Required refresh.** With the default removed and `doneStoryStart.ts`
  passing the existing case refresh, the eight
  `agent-launch-follow-up-{published-range-admission,published-sessions,file-admission,selection,line-resume,file,landed-comparison-admission,published-records}`
  specs passed all 22 caller cases in Node. The production accept entry
  already supplies the server refresh. `caffeinate -s -i npm run --silent
  typecheck:dashboard` passed with the exact required argument and caller
  edit after restoring the exploratory test conversions.

## Ordered slices

Each slice has 15 active minutes excluding commands. Across the sequence,
verified CI reads keep the same origin owner and add no branch routing rule.
Handoff and fixture cases observe different lifecycle stages of the existing
Start path. Keep each spec passing while any later slice still owns cases
from it.

### 1. Route CI status through the verified Board refresh
Type: Behavior
Status: done

A cold trunk status and an in-flight Board read use one advertisement and
transfer. Kept and malformed status asks add no origin or Actions calls.
An off-watch branch asks for its covered head and distinguishes advance,
confirmed absence, and loss of access.

Proof: Convert `intent-ci-status-shared-refresh` and
`intent-ci-status-story-branch` to Vitest using the mounted boundary already
in both files. Keep the private upload-pack witness, statuses and Actions call
counts. Use the same case-owned `ProjectRefresh` for follow-up inputs in
`doneStoryStart.ts`; make the argument required in `followUpAdmission.ts`.
Run both status specs, `review/shared-origin-trunk-required-branch`, the eight
consumer specs listed above and the dashboard typecheck.

Accepted: both cases kept every original assertion on Vitest, with
`onTestFinished` cleanup registered in `beforeEach`. The focused roster passed
11 files and 27 tests strictly in Node, and the typecheck passed. Only
`agentLaunchAccept.ts`, `doneStoryStart.ts` and
`agent-launch-follow-up-published-records` call `followUpContextInput`.

### 2. Compare Done CI at exact retained endpoints
Type: Behavior
Status: done

A Done Actions comparison and a selected range answer after the execution
checkout disappears. The Board and comparison share verified trunk and the
answer names the precise selected build and landed rerun.

Proof: Convert `ci-comparison-mounted-review`. Use the declared Done history
from `completeComparedStoryHistory`, serve it through the existing
`publishCommittedOrigin` and Actions fixture at the fake provider, and
call the mounted read. Keep a Board demand, exact upload-pack count, run and
attempt observations, and selected range. Restore the checkout even if a
proof fails.

Accepted: the Vitest case composes `startOrigin`, `publishCommittedOrigin`
and the declared Actions data, with no page fixture. It kept the Board demand,
two upload-packs, runs 102 and 103 attempt 2, and the selected range. The
checkout restoration is registered in `onTestFinished`.

### 3. Compare Taken CI from one verified claim and branch snapshot
Type: Behavior
Status: done

An off-watch Story Branch comparison obtains its claim parent and the
required branch's head together, including after a move. Deletion remains
distinguishable from a new claim whose branch was never verified.

Proof: Convert both cases of `ci-comparison-mounted-taken-branch`. Publish the
same declared planning prefix, real Take and branch commit. Serve CI at the
fake provider while the mounted case verifies the two checks, exact endpoints,
selected range and rerun. Hold the required-branch check, publish a changed
claim, and assert the refusal naming the newly uncovered branch. Keep the
profile, origin and checkout restoration owned by the case. The source file
has 237 lines. If the conversion would exceed 250, keep the two independent
scenarios in capability-named specs and share existing repository data
builders.

Accepted: five independent Vitest cases (default, range, move, deletion,
changed claim) in 247 lines. They share one setup with the checkout renamed.
`publishTakenComparedStoryBranch` also accepts `FakeGitHub`, and its two E2E
consumers passed. Vitest's reported case time includes about 1.5 s of setup.
The split adds three setups that the final timing comparison must count.

### 4. Read named retained CI history from Review while offline
Type: Behavior
Status: done

A named landing has identical build timestamps and its checkout and origin
are unavailable. The mounted history read still includes the earlier
non-landing measured build and excludes a future build using Review's Git
order. It asks neither origin nor Actions again.

Proof: Convert `ci-history-mounted-review`. Keep `keptTiedHistory` and
`futureExcluded`, warm Review through the Board read, then park the checkout
and origin. Assert exact selection and ordering with unchanged operation
counts. Keep `ci-prior-build-revision-order` as the complementary fallback
witness for retained Git elsewhere.

Accepted: the Vitest case keeps the Board warm-up, parks the checkout and
origin, and asserts the exact reference with unchanged upload-pack and GitHub
counts. The fallback witness passed unchanged.

### 5. Bind a blank Start handoff to its native conversation
Type: Behavior
Status: done

Blank auto-land Start yields a handoff through the Codex thread or Cursor
Shell hook that owns it. Codex sends no first turn, survives a parked launch
store, and revokes the handoff on Done. Missing or foreign conversations,
review Start and non-blank Start yield no ready handoff.

Proof: Convert the Cursor spec and the three policy cases from
`agent-launch-start-session-landing-policy`. Use `startOrigin`, the existing
native fakes and the real installed handoff program. Observe the bound story,
landing policy, context file and reporting command and the unchanged refusal
and revocation. Move cases out of the policy source file so its managed
delivery case and this policy proof stay within 250 lines. Keep each case's
resources explicit. Use the Vitest setup lifecycle for private origin and
server materialization, and close them on failure.

Accepted: the three Codex policy cases moved with their titles to
`agent-launch-start-session-handoff-codex`, and the Cursor spec now runs on
Vitest. Both use the server's boundary mode with its fake Codex or
`installFakeCursor`. All 31 original assertions remain. Only the managed
delivery case still runs on Chromium. Add `handoff-codex` to the final roster.

### 6. Deliver a blank isolated Start's landing and report its outcome
Type: Behavior
Status: done

The isolated blank Start's own checkout lands through the installed command.
A replacement Git directory with the same visible path and branch gets no
handoff. The accepted comparison and unfinished report reach the bound
native record, and deletion revokes the handoff.

Proof: Migrate the remaining policy-file case. Keep the private bare trunk and
the separate server process that receives the synchronous delivery child.
Read the landing context and reporting command from the actual handoff.
Check the published SHA, suffix base and capture, then run the reporting
child and check its bound receipt and post-deletion refusal. Use a private
mailbox and fake Codex transport. Keep this case independent of the native
policy assertions proved in slice 5.

Accepted: the managed delivery case runs on Vitest through the boundary
server's separate process. It keeps the published SHA, suffix base, capture,
replacement refusal, bound receipt and revocation. `codexStart.ts` keeps only
its E2E callers.

### 7. Start from installed skills and private copies with named revisions
Type: Behavior
Status: done

An empty request starts with the single initial commit and a valid empty
backlog. Described, kept and run-wide origins give later copies the right
named revisions. Concurrent copies publish, mutate objects and clean up
independently.

Proof: Convert `start-origin-default`, `start-origin-private`, and the
concurrent-case portion of `start-origin-isolation`. Keep real installed
backlog identity evidence, bare and checkout Git checks, config and pack
isolation, pushes, cleanup and surviving peer reads. The isolation spec
is already 250 lines. Keep copy ownership with this proof and the installer
source and failure cases with slice 8.

Accepted: the default and private cases run on Vitest. The concurrent case
moved unchanged to `start-origin-concurrent-copies`. `startOrigin` and run
artifacts need no Playwright worker. The isolation spec keeps its two slice 8
cases in 152 lines. Add `concurrent-copies` to the final roster.

### 8. Prepare current skills and clean only the failed layout's state
Type: Behavior
Status: done

A fresh prepare sees a working-tree skill change. Failed preparation or
initialization removes only its own artifacts and preserves the original
error. A failed demanded Codex layout leaves the completed Claude layout
readable, including for the next origin initialized from it.

Proof: Convert the remaining `start-origin-isolation` cases and replace
`start-origin-demand`'s nested runner with `startRunArtifacts` using the real
`startOriginArtifacts` registrations. Capture the real Git executable before
putting the fail-on-clone shim on PATH. Check the peer bytes, same root, Git
integrity, cleanup of the partial path before owner close, and complete
trace and owned directories after close. Retire the nested proof fixture
only after tracing its last caller. Keep source restoration and environment
cleanup in the case lifecycle.

Accepted: both remaining isolation cases and the demand case run on Vitest.
The demand case uses a direct `startRunArtifacts` owner and real Git resolved
before the shim, and keeps every outer and nested observation. The
`artifact-demand` fixture had no other caller and is retired.
`proofRecordRun.ts` keeps its Intent callers.

## Local gate and concern review

Apply the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and [outside-in proof and consumer tracing](../../../.agents/skills/dough-story-refinement/references/executable-proof.md).
Run MakeMe and any applicable page-object selection before test edits and
again for final paths. The inspected backend specs select MakeMe and no page
objects. Keep default timeouts and justify any essential per-case override.
Never use `test.slow()`.

After independent post-change refactoring, the focused gate is
`npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:backend -- <affected spec paths> --workers=1`.
Run `npm run --silent typecheck:dashboard` for the typed caller and fixture
changes. Run long macOS gates from a fully awake machine on AC. For a
removed fixture or changed caller, trace actual consumers of the changes.
Keep each original observation or record an equivalent maintained witness
before retiring its legacy entry.

After slice 8, run the equivalent baseline selection and `--list`, adding
renamed or split paths. Record zero legacy selections for this roster,
strict Node passes, a disposition for all 19 original cases, and comparable
one-worker timings and setup costs for the cutover consumer. Keep reductions
grounded in observed equivalents.

Final roster, 1 December 2026, load about 4.6, one worker. The baseline
selection plus `handoff-codex` and `concurrent-copies` lists 0 Chromium
cases. All 25 Node cases passed strictly in 37.5 s elapsed, with about 30 s
of file time. That is 22 converted cases (the 19 originals, with the two
Taken comparison cases now five) plus the three reference cases. The baselines
were 84.4 s legacy and 55.0 s reverted all-Node. The Taken comparison's five
setups account for 8.2 s, the largest file.

Slice-plan refinement was unnecessary. The mounted read, native receiver,
and private fixture experiments settled their independent proof routes.
The remaining cases fit the eight slices without a new wrapper or timeout
policy. No remaining slice-specific concern was identified.

## Execution complete

Product advice: no change. Routed CI reads and the Start-origin roster now
run in Node with nothing left on Chromium, ready for the runner cutover.
The Taken comparison's five independent setups are the roster's largest
cost, at 8.2 s.
