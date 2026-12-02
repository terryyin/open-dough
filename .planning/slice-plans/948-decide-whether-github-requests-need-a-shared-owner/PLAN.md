# Decide whether GitHub requests need a shared owner process

**Identity:** SEED-423#ask-github-without-a-shared-request-owner
**Source:** [Decide whether GitHub requests need a shared owner process](../../seeds/SEED-423-shrink-the-installed-distribution.md#ask-github-without-a-shared-request-owner)

## Goal and scope

Give maintainers a decision about the detached GitHub request owner from one
matched Open Dough Dashboard and CI workload and a controlled recovery replay.
Publish the comparison and decision in
`docs/maintainer/github-request-owner-comparison.md`. If the evidence supports
simplification, include a scoped removal proposal. Otherwise record the reason
to retain the owner and what evidence could change the recommendation.

The live workload is one fresh Intent CI status read from each of two isolated
Dashboard boundary processes and one CLI read of the configured CI workflow.
The replay makes overlap and a rate-limit response reproducible. The alternative
uses the same callers with `gh api` launched by each requesting process, with
only the rate-limit hold shared across processes. Product delivery, workflow
reruns, and changes to the deployed Dashboard are outside this story.

## Outside-in proof

| Promise | Owner | Observation |
| --- | --- | --- |
| Current owner completes the named workload for Open Dough | Slice 1 | Baseline records the Dashboard verdicts, CI workflow identity, revision and GitHub API requests |
| Matched replay shows sharing, peak in-flight requests and recovery | Slice 2 | The fake provider's arrival and completion log accounts for duplicate reads, the directed hold, and first requests after expiry in both modes |
| Direct calls complete the same live workload | Slice 3 | Side-by-side request counts, overlap, response equivalence and limits for both modes |
| Maintainer can act on the comparison | Slice 4 | Decision cites the measured rows and names the removable responsibilities or the reason to retain them |

## Slices

### 1. Observe the owner on the live Dashboard and CI workload

Type: Behavior
Status: done

Behavior: With a verified repository, private machine state and the existing
GitHub login, launch two loopback Dashboard boundary processes and release
their fresh status reads and the CI workflow read together. Record the returned
answers and trips to GitHub for the owner baseline.

- Use the worktree's `node --experimental-transform-types
  dashboard/server/boundaryServer.ts --environment development --port 0` for
  each Dashboard. Supply an isolated `projects-development.json` naming
  `open-dough`, `terryyin/open-dough`, `main`, `.planning/PRODUCT-BACKLOG.md`
  and this checkout as `localPath`. Use private machine homes and a separate
  shared `DOUGH_GITHUB_REQUEST_OWNER_ROOT`. Use the existing authorized `gh`
  credential route without copying credentials into the scratch files or logs.
- From each boundary's own origin, GET
  `/__authenticated-read?source=open-dough&intent=ci-status` with that `Origin`
  header. Run the separate command from the repository root.

  ```sh
  node Distribution/src/skills/dough-execute-plan/scripts/ci-github-diagnostic.mjs workflow terryyin/open-dough
  ```

- Record each actual `gh api` invocation at the subprocess boundary, including
  those launched by the detached owner. Keep normalized route, status, start
  and finish times, and allowlisted rate-limit headers when available. Count
  client reads, API invocations and unique request keys separately. Report Git
  transport and login discovery separately from API traffic. Use the response
  timestamps to identify overlap. Record verified trunk revision, workflow,
  and both Dashboard and CI results, ignoring only volatile timestamps in the
  answer comparison. Keep raw telemetry private.
- This is the early probe for real credential, Git fetch, owner and workflow
  reachability. Confirm the observer counts calls from the current owner and
  that the Dashboard actually reaches GitHub Actions. If the live route fails,
  settle the specific blocker before running a dependent live comparison.
  A rate-limit response ends the real trial and supplies its observed wait.

Proof: Both fresh Dashboard reads return a CI judgment for `main` and the
diagnostic returns the configured workflow. The measured interval and
provider-call log reconcile with those outcomes, including any extra calls,
or the probe records the point it could not reach.

Result (owner baseline, measured run `owner2`, origin/main `2de9610f4`
unchanged across the run): both Dashboards answered `pass` for revision
`6470fd59f`, run 46898856825, equal ignoring `checkedAt`. The diagnostic
returned `ci.yml` (id 351271804, CI, active). 3 client reads, 3 API
invocations all made by one owner (spawned by the CLI, joined by both
Dashboards), 2 unique request keys, peak API overlap 1. The workflow read ran
twice (382–798 ms for the CLI, 3225–3756 ms for the Dashboards) because the
owner shares only in-flight requests. One runs-list read (3770–6251 ms) was
shared by both Dashboards. Separately: 4 `gh auth token` login discoveries
and roughly 3.2 s of Dashboard Git origin verification before the first API
call. Rate-limit headers: core 5000, remaining 4031→4028, no `retry-after`.
Other activity on the account consumed quota concurrently.

Learnings for slice 3: cold private homes clone the review repository
(220–310 MB) and time out the 30 s read before any `gh` call, so measured
runs start from APFS clones of homes warmed through the Dashboard. The owner
outlives its callers for its 60 s idle timeout and must be ended by its
recorded pid. The reusable harness is `run.sh`, `warm.sh`, `analyze.py` and
the `bin/gh` wrapper in the job's scratch `slice1/` directory. Its runs accept
`CHECKOUT=<disposable copy>` and extra `ENV=VALUE` pairs for a dispatch
variant. Raw telemetry stays in the checkout's private evidence `slice1/`.

### 2. Compare the two modes during overlapping reads and rate-limit recovery

Type: Behavior
Status: done

Behavior: Replay identical reads, distinct reads and a directed wait against
an isolated fake GitHub. In both modes the maintainer can observe which calls
arrive, when they finish, and what all three consumers receive.

- Reuse `GitHubRequests` as the seam for both callers and preserve its scope,
  argument validation, in-process sharing, cancellation and answer handling.
  In a disposable copy, replace owner dispatch for the measured reads with
  local `gh api --include` calls. Reuse the current answer and hold rules as
  far as their contracts permit. Share the hold by host, login and resource so
  each process consults recorded cooldown before dispatch. Keep the alternative
  free of shared request admission, outstanding calls, and owner lifecycle.
  If the read or hold contract cannot be modeled by a bounded scratch change,
  stop at that finding before sizing a production replacement.
- Reuse `shared-request-owner-node.spec.ts` and its fake provider's call log,
  unfinished-call observation and controlled holds to replay matching scripts
  in each mode. Keep the same per-process workload and schedule. Release held
  responses after the requesters reach the measurement barrier in each arm,
  without assuming the owner's turn count in the direct arm.
- Compare overlapping identical and distinct requests. Direct `Retry-After`
  at one process, then ask for distinct reads of the same resource from the
  other processes during the hold and simultaneously after expiry. Account
  for refusals, outbound calls during the hold and peak in flight on recovery.
  Compare consumer results when successful and the wait reported when held
  back. Run the stress and expiry examples entirely against the fake provider.

Proof: Both arms have timestamped call counts, peak in-flight counts, hold
and post-expiry arrivals by process, and consumer results. The unmodified owner
reproduces the existing assertions for a shared read, eight turns, and one
first request after expiry. The direct arm measures its own outcomes.

Result: both anchors passed (3 cases, in the checkout and in the copy before
the edit). The scratch variant (`github-requests.mjs` +82/−1, selected by
`DOUGH_GITHUB_REQUEST_DISPATCH=direct`) keeps `request()` scope, in-process
sharing, bound and cancellation. It validates with `fixedRequest`, consults
the owner's `hold.<resource>.json` through `KeptAdmissions` before dispatch,
runs one `gh api --include` per read, and keeps the hold before reporting a
rate limit. Repeat, `coreCooldown` and `disconnect` still use the owner.
Two replay runs gave identical counts:

| Scenario | Owner | Direct |
| --- | --- | --- |
| Identical reads, 2 processes × 2 | 1 call, peak 1 | 2 calls, peak 2 |
| Distinct reads plus CI workflow read | 11 calls, peak 8, CI answered after the turns (~1836 ms) | 12 calls (shared read sent twice), peak 12, CI answered while reads were held (~1072 ms) |
| `Retry-After: 3` at one process | 0 calls during hold, 1 first request after expiry, recovery peak 3, 5 calls | 0 calls during hold, 4 first requests after expiry, recovery peak 4, 5 calls |

Consumer answers, held-back text, reported waits and CI exit codes (75 while
held) were equal in every scenario after normalizing fixture SHAs and times.
The shared hold file also held back the separate CI process. The unmodified
anchor spec under direct dispatch fails exactly on turns (11 vs 8), no owner,
and first requests after expiry (4 vs 1).

Obligations a production removal would carry, found by reading the variant:
- `KeptAdmissions` deletes every `hold.*.draft` on construction, which is safe only with a single writer, and the post-answer re-read has no lock.
- The 8-in-flight cap and the single recovery probe would be dropped or would need cross-process re-creation.
- The owner's atomic `disconnect` and its keep-running-for-another-waiter behavior would be lost.
- The owner checks the login before and after each call.
- Archive base64 handling was not exercised.
- Workflow repeat needs a bounded, never-resend direct path with accepted, refused and uncertain classification.
- `coreCooldown` has no production caller.
- No accounting covers a `gh` left by a crashed caller, which `OwnedCalls` and `earlierCallsEnded` provide today.
- `failed` loses its `owner` field.

The copy, which slice 3 reuses, is a detached worktree at
`/Users/terryyin/.claude/jobs/5475b9b6/tmp/slice2/copy`. Its patch, the scratch
replay spec and the normalized results are in the private evidence `slice2/`.

### 3. Measure direct calls on the same live workload

Type: Behavior
Status: done

Behavior: After the direct mode completes the replay, repeat slice 1 on that
mode. The maintainer can compare request traffic and answers on the real
repository and see when a difference in inputs limits the comparison.

Use equivalent clean process and cache state, the same project, credential
route, workflow and launch schedule. Verify that both arms saw the same
published head and relevant workflow/run inputs. Report unmatched results
as such. If trunk or CI moves, refresh the owner baseline once with the same
workload when it is safe to do so. Compare request counts and response headers
directly. Treat account quota deltas as context because other activity may
consume the same quota. Apply
[GitHub's REST API rate-limit guidance](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api#handle-rate-limit-errors-appropriately)
and end live sampling on a refusal. Use the replay for deliberate overlap at
the current cap and for recovery.

Proof: A matched table shows per-mode total and unique API invocations,
observed overlap, available rate-limit information and result equivalence.
Record the decisive gap if a comparable pair cannot be obtained. End owned
processes and remove scratch transport edits before publication.

Result: a matched pair from the same disposable copy, which differed only by
`DOUGH_GITHUB_REQUEST_DISPATCH=direct`. Both arms started from fresh clones of
the warm homes and fresh owner roots. Trunk had moved since slice 1, so the
owner arm refreshes the baseline. Inputs were origin/main `0dfa587f1` and main
push CI run 46980101034 (success). Trunk moved to `9ff43df76` during the
direct arm, but its Dashboards still answered `0dfa587` and run 46980101034,
so both arms observed the same head, run and workflow.

| | Owner | Direct |
| --- | --- | --- |
| API invocations | 3 (one owner spawned by the CLI, both Dashboards joined) | 5 (CLI 1, each Dashboard 2) |
| Unique request keys | 2 | 2 |
| Peak API overlap | 1 | 2 |
| `gh auth token` calls | 4 | 6 |
| Status | all 200 | all 200 |
| Rate-limit headers | core 5000, used 1512→1515 | core 5000, used 1517→1521, same reset |
| `retry-after`, 403, 429 | none | none |
| Answers | pass, `0dfa587`, run 46980101034 | equal ignoring `checkedAt`; CLI output byte-equal |

The owner's only saving was the two Dashboards' concurrent identical reads.
The CLI's workflow read arrived alone in both arms. The direct arm started no
owner. Dashboard answers were about 0.3–0.4 s faster under direct dispatch,
which is within the noise of one pair. Quota use was contiguous between the
arms, so no other activity interleaved. Owned processes were ended by
verified pid, the copy's worktree was removed, and
`slice2/direct-dispatch.patch` remains as the private record of the edit.
Raw runs are in the private evidence `slice3/`.

### 4. Give maintainers a decision grounded in the comparison

Type: Behavior
Status: done

Behavior: With the live and replay evidence, maintainers can read one report
that explains the measured tradeoff and the next justified decision.

Recommend scoping removal only when the observed answers and directed holds
remain reliable, extra requests and recovery concurrency have a defensible
operational cost, and the removable responsibilities justify the change.
Ground that judgment in the sample's headroom, overlap and recovery counts.
If the added cost, loss of coordination or missing evidence is material, retain
the owner and name the evidence or mitigation that would reopen the decision.
For a removal proposal, reassess the audit estimate against current ownership
of the socket, wire, endpoint and orphan cleanup. Account for shared cooldown,
authentication and cancellation, archives and explicit workflow repeat as
production obligations for any later proposal. Report what this comparison
actually observed.

Proof: The report identifies both modes and inputs, traces each conclusion to
an observed row or marked evidence gap, and gives a scoped removal proposal or
a reason to retain the owner. The deliverable is the report.

Result: `docs/maintainer/github-request-owner-comparison.md` recommends
retaining the owner. It cites the slice 3 live rows (3 calls against 5, peak
1 against 2, equal answers) and the slice 2 replay rows (cap 8 against 12,
one first request after expiry against 4). It also cites the multi-writer
hold race and the roughly 1,390 owner-only lines (`github-request-owner*`,
`-owned-calls`; `ReadAdmission` stays with the hold and answer path) that a
removal would partly re-create. It names
three things that would reopen the decision: a smaller file-lock admission
passing the owner spec, owner lifecycle defect cost, and real-limit evidence
that a recovery burst is harmless. Source claims were checked against the
current scripts: the draft cleanup in `github-request-kept-admissions.mjs`,
and no `coreCooldown` caller outside `GitHubRequests`.

## Execution complete

Product advice: retain the GitHub request owner. The report gives the
evidence that would reopen the decision. In SEED-423's ordering, the request
owner can leave the removal candidates, and its line estimate drops to about
1,390. `GitHubRequests.coreCooldown` has no production caller, so a small
cleanup can remove it when that area next changes. The retrospective found
that the report had counted `github-request-admission.mjs` as owner-only,
and that line count was corrected in this record's commit. It found no
process findings to record.

## Decisive premises

| Premise | Consuming operation | Observation | Revision and result |
| --- | --- | --- | --- |
| Intent CI status exercises the Actions route while Git owns the published head | Slice 1 Dashboard read | `caffeinate -s -i npm exec -- vitest run --config dashboard/backend.vitest.config.mts dashboard/backend-tests/intent/intent-ci-status-read-boundary.spec.ts` in the preparation worktree | `47756d6c3`, three cases passed. The fake-origin boundary verified the head from Git, requested Actions workflow and runs, and returned the earlier first parent's successful result. The real origin and credentials remain in slice 1. |
| Two Dashboard processes and the separate diagnostic expose cross-process counts and recovery | Slice 2 baseline replay | `caffeinate -s -i npm exec -- vitest run --config dashboard/backend.vitest.config.mts dashboard/backend-tests/observation/shared-request-owner-node.spec.ts` in the preparation worktree | `47756d6c3`, three cases passed. Same-login sharing, eight in flight, the diagnostic held with no call, and one first request after expiry were asserted at the fake provider boundary. |
| The CLI resolves this checkout's GitHub Actions configuration | Slice 1 diagnostic | `readCiConfiguration()` imported from the CLI's worktree module with Node 24.21.0 and the worktree as cwd | `47756d6c3` resolved `ci.yml` and no custom adapter. The installed `gh` reports 2.76.2. The live workflow result and end-to-end telemetry are the credentialed slice 1 probe. |

## Current decisions

- Reuse the existing Dashboard authenticated read and CI diagnostic entry
  points. They converge at `GitHubRequests`, while the replay's fake provider
  observes arrivals independently. The bench needs a disposable dispatch
  variant and a way to observe real `gh` invocations. The in-repository fake
  provider supports the replay already.
- [North Star — Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  keeps the verified head and Git traffic in their existing boundary. The
  experiment measures the API calls that remain on the CI path.
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  supports using the existing boundary and scratch instrumentation without a
  new maintained wrapper.
- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps Dashboard CI status an observation. [ADR 0010 — Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
  grounds the decision in equivalent useful answers, operational costs and
  maintenance costs for the named sample. The investigation proposes any
  production architecture change for later consideration.
- Select Trunk Mode (`--trunk`) for the report-only delivery. Keep working
  measurement evidence with this plan through execution and retain the final
  comparison in the maintainer report at wrap-up.

## Local verification

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Run long macOS checks fully awake on AC power under `caffeinate -s -i`. Slice 2
reuses the two focused backend commands above to anchor the baseline. Check
matched report rows against the captured outcomes and run `npm run format`
before committing the report. Outside-in observation owns proof of the report.

## Concern evidence

Slice-plan refinement was unnecessary. The live probe owns the credentialed
route, one replay controls overlap and recovery, and the same two readers
carry through both arms. Each slice has a bounded observation and the review
found no other slice-specific concern.
