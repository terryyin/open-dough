# GitHub request owner: shared owner versus direct calls

Decision for SEED-423#ask-github-without-a-shared-request-owner. The question
is whether Open Dough still needs the detached GitHub request owner. Every
Dashboard and CI process that asks GitHub through `gh` now shares this owner.

**Recommendation: retain the owner.** Direct calls gave the same answers and
honoured a shared hold. They also lost the cross-process controls on
concurrency and on rate-limit recovery. A removal would have to rebuild
those controls through shared files, which would eat into the estimated
line savings. The section on reopening the decision names the evidence that
would change this recommendation.

## The two modes

- **Owner (current).** `GitHubRequests` hands each read to one detached owner
  per `gh` host and login, under `DOUGH_GITHUB_REQUEST_OWNER_ROOT`. The owner
  does three things across processes:
  - It shares identical reads that are in flight at the same moment.
  - It lets at most 8 calls run at once.
  - It keeps the rate-limit hold. After the hold expires, it lets exactly one
    request go first.
- **Direct (scratch alternative).** A disposable copy with
  `DOUGH_GITHUB_REQUEST_DISPATCH=direct` keeps `GitHubRequests`, including its
  scope, validation, in-process sharing, bound and cancellation. It sends each
  read as a local `gh api --include` call. Before each call, every process
  checks the owner's `hold.<resource>.json` files and records holds there.
  This mode has no owner process, no admission turns and no cross-process
  sharing of outstanding calls. The patch changed one file (+82/−1) and is no
  longer in the product.

## Live workload

The same workload ran in both modes against `terryyin/open-dough`:
- two isolated loopback Dashboard boundary processes, each with a fresh Intent
  CI status read
- one `ci-github-diagnostic.mjs workflow` read from the CLI

All three were released together. A `gh` wrapper on `PATH` recorded every
call, including the owner's. Both modes ran from the same copy, back to back,
from equally warm private homes and fresh owner roots. Main was `0dfa587f1`,
and push CI run 46980101034 had succeeded.

| | Owner | Direct |
| --- | --- | --- |
| Client reads | 3 | 3 |
| API calls | 3 | 5 |
| Unique request keys | 2 | 2 |
| Peak API calls at once | 1 | 2 |
| `gh auth token` calls | 4 | 6 |
| Status / `retry-after` | all 200 / none | all 200 / none |
| Core quota used during the run | 1512→1515 of 5000 | 1517→1521 of 5000 |
| Answers | pass, `0dfa587`, run 46980101034 | Dashboard answers equal ignoring `checkedAt`; CLI output byte-equal |

The owner saved two calls. Both Dashboards asked for the workflow and the run
list at the same moment, and in owner mode each pair went to GitHub once. The
CLI's workflow read arrived alone, so it was a separate call in both modes. An
earlier baseline on revision `2de9610f4` gave the same owner counts.

Limits of this sample:
- It is one pair, so the 0.3–0.4 s faster direct answers are within noise.
- Quota headroom was wide (about 3,480 remaining), so live sampling never
  reached a limit.
- Git transport for verifying the published head took about 3 s before the
  first API call in each Dashboard. That traffic is outside the request owner,
  and this comparison did not count it.

## Replay: overlap and rate-limit recovery

The replay ran the existing `shared-request-owner-node.spec.ts` fake provider
with two Dashboard processes and the CLI. It used the same scripts and
schedule for both modes and ran twice with identical counts. The unmodified
owner reproduced the spec's assertions: one shared read, eight turns, and one
first request after expiry.

| Scenario | Owner | Direct |
| --- | --- | --- |
| Identical reads, 2 processes × 2 | 1 call, peak 1 | 2 calls, peak 2 |
| Distinct reads plus the CI workflow read | 11 calls, peak 8; CI read answered at about 1.8 s, after the turns | 12 calls (one shared read sent twice), peak 12; CI read answered at about 1.1 s |
| `Retry-After: 3` at one process | 0 calls during the hold; 1 first request after expiry, recovery peak 3 | 0 calls during the hold; 4 first requests after expiry, recovery peak 4 |

In every scenario the two modes matched on:
- consumer answers
- held-back text and reported waits
- CI exit codes (75 while held)

The shared hold file also held back the separate CI process.

## Why retain

- **Recovery concurrency.** Under the owner, one request goes to GitHub first
  after a directed wait. Under direct calls, every waiting process sends at
  once. [GitHub's rate-limit guidance](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api#handle-rate-limit-errors-appropriately)
  asks clients to make requests serially rather than concurrently, and to
  wait before retrying after a limit. The owner is the only place that
  enforces this across Dashboards and CI observers.
- **Concurrency cap.** Overlapping distinct reads reached 12 at once without
  the owner, against the owner's cap of 8. The number grows with every
  Dashboard and observer the user runs.
- **The hold is not multi-writer safe.** Constructing `KeptAdmissions` deletes
  every `hold.*.draft`, and the re-read after an answer takes no lock. With
  several writers, one process can delete another's draft, and that rate
  limit is then reported as a plain failure. The replay did not trigger this
  race, but a removal would have to fix it.
- **The saving does not hold up net.** The owner-only modules add up to about
  1,390 lines, just under the audit's estimate of 1,400 to 1,600:
  - `github-request-owner*.mjs` (1,214)
  - `github-request-owned-calls.mjs` (176)

  `ReadAdmission` in `github-request-admission.mjs` stays, because the hold
  and answer path that direct calls reuse depends on it.

  A removal still has to provide everything below. Together with the
  concurrency cap and the recovery probe, these are the coordination the
  owner already supplies:
  - a multi-writer-safe hold
  - a bounded direct workflow repeat that never resends, keeps its accepted,
    refused and uncertain classification, and refuses while held
  - login checks before and after each call
  - accounting for `gh` processes left by a crashed caller, which
    `OwnedCalls` and `earlierCallsEnded` cover today
  - tested archive answers
- **The extra traffic is affordable but not free.** On this workload direct
  calls cost 5 calls against 3, and 6 login discoveries against 4. Headroom
  absorbs that today, so traffic alone would not justify keeping the owner.

## What would reopen the decision

- A file-lock design for cross-process admission that does all of the
  following:
  - provides the cap of 8, the single first request after expiry, and a
    multi-writer-safe hold
  - passes the existing `shared-request-owner-node.spec.ts` assertions
  - removes clearly more lines than it adds against the roughly 1,390
    owner-only lines
- Evidence that the owner's lifecycle has an ongoing defect cost, such as
  orphaned owners, socket or endpoint failures, or repairs in the owner
  modules that outweigh the coordination it provides.
- Evidence that the recovery burst is harmless at the real limit. This
  comparison never reached one, so the replay supplies the only evidence. A
  production refusal followed by simultaneous retries that GitHub accepts
  would weaken the first reason above.

Two cleanups stand on their own and would not reopen the decision:
- `coreCooldown` has no production caller.
- Direct dispatch would also need to cache the login per process.
