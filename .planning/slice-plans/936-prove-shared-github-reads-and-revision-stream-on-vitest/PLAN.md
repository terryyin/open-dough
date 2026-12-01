# Prove shared GitHub reads and the revision stream in Node Vitest

**Identity:** SEED-413#shared-github-reads-and-revision-stream-via-vitest
**Source:** [SEED-413 story](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#shared-github-reads-and-revision-stream-via-vitest)

## Goal and scope

Give Dashboard maintainers Node Vitest feedback on the 28 legacy backend
cases named in the seed. Consolidate proven duplicate assertions and migrate
the remaining observations. Preserve the existing request, process, Git and
stream contracts. The diagnostic-evidence story, routed origins, whole-runner
cutover, and browser journeys keep their existing owners.

## Current decisions

- Use one production owner per kind of work. Pinned GitHub reads follow the
  request owner's eligibility, waiters and bound. Board opens, HTTP checks
  and streams demand one verified Git refresh through `ProjectRefresh`.
  The stream owns its own cadence, subscribers and frame delivery. No second
  refresh implementation, parallel response type, or new test-support wrapper
  is required.
- Reuse `authenticated-read-owned-{lifetime,bound,close}` for real CLI PID
  and request lifetime observations. They use `startInProcessAuthenticatedRead`,
  which calls the production `localBoundaryPlugin` hooks over Node HTTP.
  The old retry cases also compare the returned body. Carry that observation
  into the replacements. Keep a separate launched boundary process for
  signal-to-exit proof and observe its child before fixture cleanup runs.
- Use the real `ProjectRefresh`, `PinnedTexts` and `BranchHeads` for typed
  verification. The existing `verifiedOriginTrunkCase.ts` and
  `authenticated-branch-read-boundary.spec.ts` show the MakeMe repository
  and private Git configuration. Keep the existing upload-pack gate and
  inspect `boardConfirmation` independently of the returned answer.
- Use the existing Node HTTP fixture for request abort, stream framing,
  sharing across endpoint kinds and plugin-close proofs. Reuse
  `controlledRevisionStream.ts` for cadence. A plain Node HTTP server cannot
  exercise Vite's preview compression, so keep the preview entry for that
  case. Use the mounted review-state and read boundaries together for review
  frames, with a real save and SSE subscriber.
- The [runtime repository fixture story](../935-declare-runtime-observation-repository-state/PLAN.md)
  is also changing Git test setup. Recheck trunk for fixture changes before
  editing. Use its builder capabilities if already landed. The current
  MakeMe and materializer route suffices, with branch moves during a check
  left visible as test actions.

## North Star and decisions

[Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
and [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
guide the typed entry points, wire witnesses and removal of obsolete setup.
[Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
guides the check shared by Board and stream consumers and the durable pin.
[ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
guides direct domain mapping and cohesive proof.
[ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
keeps SSE as the live status channel.
[ADR 0010, Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
grounds the comparison in retained coverage, runner time and fixture cost.

## Observed premises and baseline

On 1 December 2026, fetched trunk and this worktree were at `beb694e309`.
Node 24.21.0, macOS on AC, 16 logical CPUs, initial load about 8.8.
One worker kept the Git and CLI witnesses sequenced. Dependencies matched the
integration checkout lockfile. No live GitHub service was used.

From the repository root, the following selection with `--list` gave 28
Chromium cases in the 12 source specs and eight Node cases in the three
lifetime proof specs. Running it with a proof record and times passed all 36
strictly. The reported attempt durations totaled 42.181 s for Chromium and
11.660 s for Node. The combined runner reported 63.895 s elapsed.

```sh
selection='observation/authenticated-read-(plugin-hooks|revision-check|revision-stream(-reviews|-setup-departure)?|shared-failures|shared-trunk|shared-waiters|shutdown|subprocess-lifecycle|turns|verified-branches|owned-(bound|close|lifetime))\.spec\.ts$'
proof_dir=$(mktemp -d "${TMPDIR:-/tmp}/shared-read-proof.XXXXXX")
OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD="$proof_dir/proof.json" \
  OPEN_DOUGH_DASHBOARD_BACKEND_TIMES="$proof_dir/times.txt" \
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  caffeinate -s -i npm run --silent test:dashboard:backend -- "$selection" --workers=1
```

Two reverted scratch runs at that revision changed runner imports and hook
syntax only. Both used the same command form and worker count above:

- `observation/authenticated-read-revision-stream(-reviews|-setup-departure)?\.spec\.ts$`
  ran 12 Node cases, all passed, including the preview's first frame,
  the shared pace and last-close assertions, held setup, and the POST-to-SSE
  review subscription. Vitest reported 12.15 s.
- `observation/authenticated-(read-(revision-check|shared-trunk|shutdown|subprocess-lifecycle|verified-branches)|branch-read-boundary)\.spec\.ts$`
  ran 12 Node cases, all passed, including real Git probe/fetch, retained
  confirmations, HTTP/stream sharing, and the separate-process CLI witness.
  The two existing typed branch cases also reached real Git through the
  configured private origin. Vitest reported 21.40 s.

A third reverted scratch run used the same runner with
`observation/authenticated-read-subprocess-lifecycle\.spec\.ts$`,
`observation/authenticated-branch-read-boundary\.spec\.ts$`, and
`review/story-review-shared-board-trunk\.spec\.ts$`, plus
`--grep 'server itself closes|reads recorded plans only|joins the Board'`.
The launched boundary's PID exited on its own TERM with the CLI PID already
gone before fixture cleanup. The typed branch spec called
`performHttpRevisionCheck` directly and observed the real verified head.
The maintained Board/Done case observed joined demand and a single held Git
refresh. All three cases passed on Node in 7.05 s.

The scratch runs establish runner and fixture reachability. Each slice below
owns discrimination for its final observations, including the retry body,
the separate process before cleanup, and review frames on the unrequested
stream. Project behavior was exercised with the existing fixtures and is
preserved by the migration.

## Ordered slices

Each slice has a 15-active-minute budget, excluding commands. Source spec
names below are relative to `dashboard/backend-tests/observation/` and use the
`authenticated-read-` prefix unless written otherwise.

### 1. Shared pinned reads end when their waiters or bound end

Type: Behavior
Status: done

Two readers join one held CLI lookup. One departure leaves its peer's
answer and the child live. Last departure or the work's own deadline ends
the child, and a later read runs again and returns the expected body.
A late joiner sees the held lookup's timeout within its own bound.

Proof: Use the existing `owned-lifetime` and `owned-bound` inputs: a pinned
allocation query from the published fixture, real CLI transport and
independent provider call counts. Add the body equality to both successful
retry assertions. Run both Node specs and confirm the abort, deadline and
retry assertions distinguish their respective outcomes before retiring
`shared-failures`, the first two `shared-waiters` cases and the disconnect
and timeout cases in `subprocess-lifecycle` (five legacy cases). Keep the
shutdown cases until slice 2.

Accepted: `owned-lifetime` observes one departure (peer answer, live child)
and last departure (SIGTERM, retry body). `owned-bound` observes the own
deadline (exact timeout body) and the late joiner. Breaking the waiter count
failed the departure cases. Tripling the shared read's own timer in
`OutstandingReads.#started` failed the late joiner's own-bound assertion.
Changing the constructor bound alone did not, because the request owner names
its bound per read. `ghExitedBy` left `dashboardServer.ts` with its last
callers.

### 2. Dashboard shutdown releases pinned children and queued reads

Type: Behavior
Status: done

Close the installed boundary with clients still connected. Active children
end, a shared read made one upstream call, queued requests make none, and a
later read receives the closing refusal. Keep the separate-process shutdown
case to observe the child gone when the launched boundary exits after its
own shutdown signal. Record both PIDs before the signal and check the child
before closing the fixture, which can sweep it independently.

Proof: Use `owned-close` for the isolated production development hook, including the
refusal, and the remaining `subprocess-lifecycle` case for the private
boundary process. Check `owned-close` fails when the close hook omits cleanup
and passes with the hook restored. Retire the overlapping `plugin-hooks`,
`turns` and final `shared-waiters` checks only after their Node counterparts
pass. Four legacy cases are accounted for here.

Accepted: `owned-close` observes the close hook, one shared upstream call
(now asserted as the shared allocation), queued reads with none, and the 503
closing refusal. Omitting the cleanup in `closeServer()` failed all four
cases. `subprocess-lifecycle` runs on Node and observes the child gone after
the launched boundary exits, before fixture close. `plugin-hooks`, `turns`
and `shared-waiters` are retired, and the `arrived` helper left with them.

### 3. Board and fallback readers share verified trunk

Type: Behavior
Status: done

Two Board demands on one held origin return the same backlog, revision and
ask time. A later demand with no reuse probes again. Streams and the ordinary
HTTP fallback share a verified observation while a fresh fallback waits for
the next one. An origin or write failure returns the distinct HTTP failure
and leaves the former confirmation. Closing during a held upload-pack
settles the open and releases Git before close returns.

Proof: Migrate `shared-trunk`, `revision-check` and `shutdown`. Where the result
is a Board read, call `performVerifiedTrunkRead` with the source, the same
`ProjectRefresh.trunks` and `pinned`, and independent signals. Use observable
admission to release the held Git only after both demands arrive. Keep the
mixed HTTP/SSE and server shutdown cases through the mounted production
entries. Assert counted probe/fetch, distinct later ask time, read and
confirmation equality, and Git exit before the fixture releases its gate.
Slice 5 owns the invalid-request cases in `revision-check`.

Accepted: `shared-trunk` is a typed Board read through
`performVerifiedTrunkRead` with a real `ProjectRefresh` at zero reuse. It
asserts equal reads, the counted upload-pack log, `boardConfirmation` and a
new ask time on the later probe. `revision-check` (all three cases, including
slice 5's refusal) and `shutdown` now run on Node unchanged. Disabling
joining, ignoring the reuse window, or a `close()` that neither aborts nor
waits each failed its case. The Board/Done `review/story-review-shared-board-trunk`
case covers a different pairing, so both stay. Refactor pass skipped: only
subject specs changed and no existing accessor matches the new `askedAt`.

### 4. Watched branch confirmations follow verified Git

Type: Behavior
Status: done

A branch moves between advertisement and fetch, or a probe fails after a
deletion. The former confirmation survives. A later verified check reports
the later head or confirmed absence with a new confirmation time.

Proof: Migrate the two `verified-branches` cases. Start from
`performHttpRevisionCheck` with `PublishedSource`, a typed revision check
(`since`, `watched`, `fresh`), `BranchHeads` and the real refresh and signal.
Use the same private origin, branch move and failed probe. Keep the
independent file and operation assertions. Verify no fallback GitHub lookup
and prove that a failed check cannot advance the file or report absence.

Accepted: both cases start from `performHttpRevisionCheck` with a mocked,
never-called `runGh`. A held check raced by branch moves rejects as origin
unavailable and keeps the former confirmation; the next check records the
later head. After deletion, a failed probe keeps the file and the restored
origin confirms absence with a newer time. Writing the file from a raced check,
or answering absence from an unverified trunk, failed the cases. The typed
entry throws `GhFailure` from `verifiedTrunk`; the HTTP 502 text remains
observed by `revision-check`'s failure case. Refactor pass skipped: only the
subject spec changed.

### 5. Stream admission and first frame work over the wire

Type: Behavior
Status: done

An admitted open gets an uncacheable SSE response and first event promptly
in development and Vite preview with gzip accepted. An invalid revision
check or a foreign origin gets the appropriate refusal before remote work.

Proof: Move `revision-stream` to Vitest with existing stream inputs, preserving its
other cases for slice 6. Exercise malformed and mixed `since` asks with the
production parser and keep the HTTP refusal status and no-upstream checks
in `revision-check` where admission crosses the adapter. Run both specs,
including the real preview. Observe the first frame as well as the response headers.

Accepted: `revision-stream` runs on Node with all seven cases. The open case
checks `no-store` and the first frame. The preview case requires headers and
first frame within 2 s, and failed with a 2.5 s delayed frame. Disabling the
origin check failed the cross-site case. `revision-check` calls
`parseRequestedRead` for malformed and mixed `since` asks, and its HTTP case
keeps one malformed ask, the unknown project and the foreign origin with no
upstream work. Removing `flushHeaders` left the preview case passing, so
that flush is not shown to be load-bearing. Refactor pass skipped: only
subject specs changed.

### 6. Established streams share cadence and publish observed failures

Type: Behavior
Status: done

Streams at different displayed revisions share a verified check. One
departure leaves a peer subscribed. Last departure or boundary close ends
delivery and cancels later ticks. A failed durable write, unreachable origin
or credential refusal produces its distinct stream event.

Proof: Use the existing held Git and controlled pace with independent HTTP
subscribers in `revision-stream`. Observe one probe/fetch, zero early
operations, each subscriber's changed flag, confirmation beside the
reported observation, and no further Git after the last departure or
boundary close. Retain distinct failure events and the unchanged durable
confirmation after the write failure. Run the whole migrated spec.

Accepted: every listed observation was already asserted. Breaking shared
ticks, last-departure close, close's timer cleanup, the write-failure event,
or the unavailable/credential distinction each failed its own case. A
whole-spec run timed out the slice 5 preview case at 5 s under load, because
preview startup (about 4 s) counted inside the case. The preview now starts in
its own describe's setup hook. Five consecutive whole-spec runs passed with
the case at 0.5–1.1 s, and a 2.5 s delayed first frame still failed it.
Refactor pass skipped: only the subject spec changed.

CI repair: the regrouped preview case lost its title, and
`Distribution/tests/test-runner/dashboard-concurrent-runs.sh` selects and
asserts that exact title, so CI's Distribution Tests found no tests. The
original title is restored and that script passes locally. The consumer
trace for a renamed case title has to include the scripts that select it.

### 7. Stream departure during setup prevents an orphan observation

Type: Behavior
Status: done

The request-owner scope resolution is held before a stream joins. A cut
socket or boundary close must leave no work for that subscriber. A live peer
under the same hold receives events and its eventual close stops observation.

Proof: Migrate all four `revision-stream-setup-departure` cases with the real
disconnect and close inputs and existing auth hold. Observe a reached hold
before the trigger, release it, and observe the expected response end or
first events and the Git counts over subsequent paces. Use the existing
clock or observed disconnect where needed to distinguish cleanup from a
test that never admitted the open. Run the four cases together.

Accepted: all four cases run on Node. A departed open that still joined
starts paced Git about 0.5 s later, so the cut-socket case now waits 12 paces
with no operations. It failed with that fault, and the live-peer case also
caught it. A peer close that leaves observation running failed the peer case.
A boundary close that ignores setup left the response open. Two final runs
took 4.5 s for the spec at load about 3.7. Refactor pass skipped: only the
subject spec changed. The seed's trunk link amendment is absorbed here.

### 8. Review frames reach only subscribed streams in saved order

Type: Behavior
Status: done

Two streams requesting review states receive their initial frame, no frame
for a refused save, and the next sequence for an accepted save. A stream
that omitted the request continues receiving only revision frames.

Proof: Migrate `revision-stream-reviews`. Use the existing Node frame reader for
the unrequested stream too. Observe it through a revision event after the
save and assert it received no review frame. Keep the successful and
refused POST through the real review-state boundary. Run the migrated spec
and the typed `review/story-review-state-changes.spec.ts` proof.

Accepted: the reviews spec runs on Node. The unrequested stream is now read
with the spec's own frame reader. After the save it receives a revision
event and no review frame. Broadcasting review states to every stream,
announcing a refused save, or leaving the sequence at 0 each failed the case.
Three runs passed, with the case at 1.1–1.8 s. Refactor pass skipped: only
the subject spec changed.

## Local verification and concern review

Apply the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and [outside-in proof and consumer tracing](../../../.agents/skills/dough-story-refinement/references/executable-proof.md).
Before changing any test, select MakeMe and any applicable page-object
convention. Keep assertions separate from fixture construction.
Keep default timeouts and justify any essential override on its individual
case. Never use `test.slow()`. Run long macOS gates from a fully awake
machine on AC under `caffeinate -s -i`.

Focused command, preceded by the independent post-change refactor pass:
`npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- <affected spec paths> --workers=1`.
Also run `npm run --silent typecheck:dashboard` for changed typed entries and
fixtures. For removals or changed helper contracts, run the consumer trace
and retain the disposition for each affected assertion and caller. Remove a
test-support helper only after its last caller leaves.

After slice 8, rerun the baseline selection and its `--list` with any
renamed paths included. Verify zero legacy selections for these 12 specs,
a maintained observer for each of the 28 original cases, strict passes and
comparable one-worker durations. Record the counts and fixture removals for
the runner-cutover consumer. The rest of Dashboard Backend Test stays on
its current routing until that consumer acts.

Final verification on 1 December 2026, load about 3.8: the baseline
selection lists zero Chromium cases. The proof record holds 31 Node cases,
and all passed strictly. The combined runner took 30.6 s, against 63.9 s for
36 cases at the baseline. `shared-failures`, `shared-waiters`, `plugin-hooks`
and `turns` are deleted, and their cases are observed by `owned-lifetime`,
`owned-bound` and `owned-close`. The other eight source specs keep their
paths on Node. The three new cases are `revision-check`'s parser refusals.
Removed fixtures: `ghExitedBy` (now `readExitSignal` in `processGroup.ts`)
and `turnReads.arrived`.

Refinement was not needed. The slice sequence reuses the existing owners
with independent proof for pinned lifetime, Git confirmation, transport,
stream setup, and review delivery. The cases that share a source file keep
their runner green while later slices check their own observations. No
remaining slice-specific concern was identified.

## Execution complete

Product advice: ready for wrap-up. The supplier condition on
[runner retirement](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#retire-legacy-dashboard-backend-runner)
is met: no shared GitHub read or revision-stream unit case depends on the
legacy backend runner. Give Intent Coverage the preview gzip promptness
promise as its risky promise. Removing `res.flushHeaders()` in
`dashboard/server/revisionStreamObservation.ts` left the preview case
passing. So either the flush is unnecessary, or the case does not reproduce
compression buffering and its startup cost needs reconsidering. Otherwise
no change to priorities.
