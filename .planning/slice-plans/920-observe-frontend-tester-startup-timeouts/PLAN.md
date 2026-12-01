# Observe frontend tester startup timeouts

**Identity:** SEED-452#observe-frontend-tester-startup-timeouts

**Source:** [Observe frontend tester startup timeouts](../../seeds/SEED-452-observe-frontend-tester-startup-timeouts.md#observe-frontend-tester-startup-timeouts)

## Goal and scope

Ordinary hosted `dashboard-frontend` runs carry the passive tester socket
capture from SEED-324's probe
([`edc4fb196`](https://github.com/terryyin/open-dough/commit/edc4fb1961d557517dc6de12611b9fc643bf5e5b))
for one bounded window. The window closes at the first matching tester
startup timeout or after five counted trunk runs. The capture is then
removed, and the result is recorded where maintainers find it.

Counted runs: trunk CI runs whose `dashboard-frontend` job completes after
the capture lands. Cancelled or skipped jobs do not count. A matching timeout
on any run that carries the capture, including a story-branch run, ends the
window early.

Excluded: any Vitest patch or workaround, changes to test selection, worker
count, case or connection timeouts, and `.github/workflows/ci.yml`. The
existing `dashboard-frontend-failure-output` artifact step already uploads
`dashboard/frontend-tests/test-results/` whenever the job is not cancelled.

## Key examples

- An initial upgrade fails, the same tester RPC/session opens a replacement
  with HTTP 101, and `response:prepare` still reports `Cannot connect to the
  server in 60 seconds`: matches the stale-waiter mechanism.
- A tester's upgrades keep failing with no later 101 before the timeout: a
  different diagnosis. Resource samples and server errors are the evidence.
- Five counted runs with no tester startup timeout: the window closes with
  the original cause unresolved.
- A trunk run cancelled before its frontend job completes neither counts
  nor ends the window.

## Current decisions

- **Trunk Mode (`--trunk`).** The capture must reach trunk for ordinary
  runs to carry it. Slice 1 lands it, and slice 2 removes it from trunk.
- **Reuse, don't redesign.** Restore `scripts/frontend-socket-capture.mjs`,
  `scripts/frontend-socket-browser-capture.mjs` and the
  `dashboard/frontend.vitest.config.mts` hunk byte for byte from
  `edc4fb196`. Only the `scripts/test-frontend.mjs` gate changes: it enables
  capture when `GITHUB_ACTIONS === "true"` (any event) and
  `OPEN_DOUGH_FRONTEND_SOCKET_EVIDENCE` is unset. The evidence file stays at
  `dashboard/frontend-tests/test-results/frontend-socket-evidence.jsonl`, the
  path the existing artifact uploads. Local runs stay off unless the env var
  is set.
- **Removal is unconditional.** Whichever condition closes the window, slice
  2 restores the runner and config to their pre-slice-1 bytes and deletes
  both modules.
- **Recording home.** The window's result goes to a project test finding:
  an index entry in `ProjectFindings.md` with its detailed record in
  `docs/maintainer/project-test-findings.md`, following those files' format.
  It names each counted run, the artifact links, the classification against
  the key examples, and excerpts for any matching tester, because artifacts
  expire after 7 days. Credentials and request bodies are never captured or
  copied.
- **A matching failure is the observation target, not a regression of this
  story.** Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  as written. Its repair, such as a Vitest patch, is deferred by the source.
  The finding names the follow-up decision, and the maintainer owns it.
- **Analysis tooling is scratch.** A summarizer for the JSONL lives in the
  job tmp directory and is not committed.

North Star: no topic in [`NORTH-STAR.md`](../../NORTH-STAR.md) bears on this
temporary CI diagnostic.

## Decisive premises

| Consumer and premise | Observation and result |
| --- | --- |
| Slice 1: the capture reapplies to current trunk without adaptation. | `git diff edc4fb196^ origin/main -- scripts/test-frontend.mjs dashboard/frontend.vitest.config.mts` is empty at `origin/main` fetched 1 December 2026. Also unchanged since `edc4fb196`: `ci.yml`, `package-lock.json`, `browserArgs.ts` and `dashboard-group-run.mjs`. |
| Slice 1: the restored capture records correlated tester evidence through the ordinary runner. | In this workspace at `bad813a8e` (Node 24.21.0, load 6.4, AC), a scratch `git checkout edc4fb196 --` of both modules and the config, then `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_FRONTEND_SOCKET_EVIDENCE=<tmp>/ev.jsonl caffeinate -s -i npm run --silent test:dashboard:frontend -- intent-ci-cues-dark-contrast`, exited 0 with 1/1 passed. The 20-record (3,515 bytes) capture had server and browser upgrade status 101 under matching `rpcId`/`sessionId`, `ack:prepare`, `response:prepare`, a resource sample and page close. The scratch was reverted and the tree is clean. The `GITHUB_ACTIONS` gate is not yet observed; slice 1 proves it. |
| Slice 2: the hosted artifact retains evidence on a passing run, and capture keeps ordinary timing. | [Run 46217976769](https://github.com/terryyin/open-dough/actions/runs/46217976769) on `edc4fb196` retained 635,652 bytes of evidence in `dashboard-frontend-failure-output`. Its frontend job took 146 s, against 147–215 s for the four latest successful trunk runs on 30 November 2026. |
| Slice 2: five counted runs arrive within hours. | 30 trunk CI runs between 29 Nov 14:26Z and 30 Nov 22:40Z (`gh run list --workflow ci.yml --branch main`). `.planning/**` and `docs/**`-only pushes start none. |

## Slices

### 1. Hosted frontend runs record tester socket evidence
Type: Behavior
Status: done
Proof: focused runner runs plus `npm run --silent lint -- --authored`

Behavior: a frontend group run under GitHub Actions → the ordinary runner
starts → `frontend-socket-evidence.jsonl` appears beside the per-run
directories, with server and browser upgrade statuses and the prepare
acknowledgement and response under the same tester RPC/session identities.
A local run without the env var creates no capture.

Proof: `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES GITHUB_ACTIONS=true caffeinate -s -i npm run --silent test:dashboard:frontend -- intent-ci-cues-dark-contrast`
leaves the evidence file at the artifact path with the correlated events. The
same command without `GITHUB_ACTIONS=true` leaves no evidence file. Remove the
local evidence file afterwards. Land on trunk, then confirm the first hosted
run's `dashboard-frontend-failure-output` artifact contains the file.

Accepted local proof (1 December 2026, load 8.4, AC, Node 24.21.0): with
`GITHUB_ACTIONS=true`, 1/1 passed and the 20-record (3,521 bytes) evidence
file held server and browser upgrade status 101, `ack:prepare` and
`response:prepare` under matching `rpcId`/`sessionId`. Without it, 1/1 passed
and no evidence file appeared. The runner change is the reviewed probe's
bytes plus the widened gate, so the independent refactor was not required.
Execution started in Story Branch Mode, so the first hosted check is the
story-branch run; reaching trunk needs a Dough Land `--keep-worktree`
go-ahead.

Hosted proof: story-branch [run 46544668486](https://github.com/terryyin/open-dough/actions/runs/46544668486)
on `7937b838` passed `dashboard-frontend`, and its
`dashboard-frontend-failure-output` artifact held a 3,209-record (669,648
bytes) evidence file. That run's `e2e / shard 6/6` failure in
`automatic-start-messages.spec.ts:26` was already repaired on trunk by
`d084bcf67`; merging trunk (`b3599790`) brought it in, and the spec passed
locally. On 1 December 2026 the developer approved landing with Dough Land
`--keep-worktree` once the branch CI is green, followed by slice 2 in this
worktree.

### 2. The observation window closes with its result recorded and the capture removed
Type: Behavior
Status: done
Proof: per-run artifact classification, byte-identical removal, findings entry

Behavior: counted hosted runs carry the capture → the first matching tester
startup timeout or the fifth counted run → the capture is gone from trunk,
and the project test finding records each run, the artifact links, and a
classification against the key examples. Any matching tester's events are
excerpted so they survive artifact expiry.

Proof: for each counted run and any capture-carrying run that fails with a
tester startup timeout, download the artifact and summarize it with the
scratch summarizer. Per tester, report upgrade statuses, reconnects,
prepare outcome, and resource samples. Classify it against the key examples.
Each counted run must contain the evidence file; a missing file stops the
window as a coverage defect. After removal, `git diff edc4fb196^ HEAD --
scripts/test-frontend.mjs dashboard/frontend.vitest.config.mts` is empty, and
neither module exists. One focused `npm run --silent test:dashboard:frontend
-- intent-ci-cues-dark-contrast` passes. The findings entry and the removal
publish to trunk.

Accepted proof (1 December 2026): the capture landed on trunk as
`24ee5f240`. The five counted trunk runs, 46605415026, 46606400875,
46609781938, 46611749054 and 46621961931, all passed `dashboard-frontend`,
and each artifact held the evidence file (673,721–676,516 bytes). The scratch
summary found 358 connections per run (352 testers, 6 orchestrators), all
upgrades 101, every tester answered on prepare, and no `Cannot connect` record. That is the third key example: the
window closed with the cause unresolved. The only other frontend failure in
the window (run 46617498758) was on a branch without the capture. After
removal, `git diff edc4fb196^ -- scripts/test-frontend.mjs
dashboard/frontend.vitest.config.mts` is empty, both modules are gone, and the
focused `intent-ci-cues-dark-contrast` run passed 1/1 without writing
evidence. The result is [DD-671](../../../docs/maintainer/project-test-findings.md#dd-671).
Story closure integrates the removal and finding into trunk.

## Execution complete

Product advice: no change. The window closed with the cause unresolved
([DD-671](../../../docs/maintainer/project-test-findings.md#dd-671)). The
maintainer decides at the next hosted tester startup timeout whether to
restore the capture for another window or pursue the deferred Vitest patch.

## Concern evidence

Refinement not needed: two cohesive Behavior slices, each with one proof
loop. Slice 2's duration depends on trunk CI cadence and is bounded by the
five-run count. This review identified no remaining slice-specific concern.
