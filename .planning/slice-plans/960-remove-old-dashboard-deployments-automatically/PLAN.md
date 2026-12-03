# Remove old dashboard deployments automatically

**Identity:** SEED-370#remove-old-dashboard-deployments-automatically
**Source:** [Story](../../seeds/SEED-370-remove-old-dashboard-deployments.md#remove-old-dashboard-deployments-automatically)

## Goal and scope

The production watcher keeps `~/.open-dough/dashboard/deployments` from
growing. One removal pass removes every deployment directory that no live
process uses and that the watcher is neither staging nor serving. It runs once
the watcher is serving, after each successful switch, and when the watcher
stops. This pass replaces the watcher's existing single-directory removals. A
deployment is in use while a live process's executable, arguments, or working
directory lie inside it. Such a deployment stays, and a later pass removes it
after nothing uses it. Each failed removal gets one watcher log line naming the
directory and the reason, the dashboard keeps serving, and the next pass
retries. The pass only removes entries named like a deployment
(`<12 hex>-<suffix>` directories).

Excluded: recently replaced deployments are not kept (Terry, 2026-12-03:
nothing reuses them). Leftover `*.tmp` files beside machine documents are
[a separate story](../../seeds/SEED-370-remove-old-dashboard-deployments.md#remove-interrupted-write-leftovers).
Staging failures keep their existing immediate removal in `stageDeployment`.

Key examples are in the story: switch without users, runner still using the
old one, leftovers at start, failed removal, and continuity during the pass.

## Current decisions

- One owner: a new production module beside
  [`productionDeployment.mjs`](../../../dashboard/server/productionDeployment.mjs)
  owns the pass. It takes the deployments root and the directories the watcher
  holds, reads the live users, removes the rest and returns each removal
  failure. [`watch-dashboard.mjs`](../../../scripts/watch-dashboard.mjs) calls
  it at the three points above and prints its failures. It no longer calls
  `remove()` on a retired or staged deployment. The candidate's
  `remove()` after a failed replacement stays, because nothing has run from
  it.
- Live users come from `ps -axww -o pid=,command=` (arguments) and
  `lsof -a -u <uid> -d cwd,txt -Ffn` (working directories and executable text).
  Match working directories to arguments by PID to recognize relative paths.
  A process listing that fails counts as a failed pass: report it and remove
  nothing, since an unknown user may be running from any deployment.
- Follow the North Star's
  [testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Vitest and Playwright roles](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  backend Vitest drives the pass with a real temporary root and real child
  processes, with no process-listing substitute. The e2e watcher journey proves
  the wiring once. Plant leftover directories through a MakeMe builder step,
  not a new test-support wrapper.
- `e2e/runtime/production-watcher-updates.spec.ts` (249 lines) and
  `e2e/runtime/productionUpdateJourney.ts` (246 lines) are near the 250-line
  limit. Slice 2 replaces the existing "superseded checkouts are retired" case
  in place rather than adding a case. It plants leftovers through the builder
  step. If either file would still exceed 250 lines, move the three CI-policy
  skip cases into their own spec with their own journey. They share no state
  with the removal cases.
- Follow the repository [test conventions](../../../AGENTS.md#test-automation)
  and [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
  A delegated focused proof command starts with
  `npm run --silent lint -- --authored &&`. The e2e watcher journey runs real
  `npm ci` and builds. Run it from an awake machine on AC power under
  `caffeinate -s -i`.

## Decisive premises

Observed on Terry's machine on 2026-12-03 at `7641fb01e`.

| Consuming operation | Observation and consequence |
| --- | --- |
| Finding live users of a deployment | `ps -axww -o pid=,command=` listed six processes with a deployment path in their arguments, including `runnerMain.ts` from the removed `9f71f54b66fc-…` and `github-request-owner.mjs` from the removed `b0b56407f6d1-…`. `lsof -a -u $USER -d cwd -Fpn` listed working directories in `993bf6977cf5-…` (served) and `9f71f54b66fc-…` (runner). Both sources find the observed users, so the in-use rule uses both. |
| Existing removal deletes in-use deployments | The same listing: the runner and request owner run from directories the watcher already removed. The pass must consult live users, including at watcher stop, because the runner outlives the watcher. |
| A process can replace its executable argument | A macOS child spawned from `/bin/sleep` with a custom `argv0` showed the custom value in `ps` and `/bin/sleep` under `txt` in `lsof`. Read `txt` along with `cwd` so a renamed process still protects its executable's deployment. The combined user listing succeeded locally in 3.7 seconds and produced about 515 KB. |
| `fs.rm` on a real ~50 KB leftover | Slice 1 confirmed that `fs.promises.rm(..., { recursive: true, force: true })` removes the real leftover in place. |

## Ordered slices

### 1. Observe whether a real leftover deployment can be removed
Type: Behavior (early probe)
Status: done

Get Terry's permission first. Then run `node -e` with the same
`fs.promises.rm(dir, {recursive: true, force: true})` on one real ~50 KB
leftover under `~/.open-dough/dashboard/deployments` that `ps` and `lsof`
show no process using, for example `073e95d2d08c-Hap0fe`. Record whether
the directory is gone, and any error code.

Proof: `ls` of the directory afterwards and the call's result, recorded here.
If the directory is gone, slice 2 proceeds as planned. If an error is
returned, slice 2 still reports it, but record the cause before slice 2. If
the call succeeds and the file stays, stop: the pass would report success
for a directory that remains. Replan slice 2 to check that the directory is
gone and diagnose what recreates or keeps the file.

Observed on 2026-12-03 at `fe87ff96d`, with Terry's approval. The `ps` and
`lsof` listings succeeded immediately before removal and contained no
references to the 52 KB leftover `073e95d2d08c-Hap0fe`. The `rm` call resolved
without an error code, and `ls -ld` then exited 1 with `No such file or directory`.

### 2. The watcher removes every unused deployment and keeps those in use
Type: Behavior
Status: done

A deployments root holds the served deployment, leftovers from earlier runs,
a deployment with a live process working in it, one named in a live process's
arguments, and an unrelated file. The watcher reaches each pass point (once
it is serving, after a switch, and at stop). Every unused deployment is gone,
and the in-use deployments, the watcher's own and the unrelated file stay.
Once the process using a kept deployment ends, the next pass removes it. A
deployment that cannot be removed produces one log line with its directory and
reason, and the other removals still happen.

Proof:
- Backend Vitest (`dashboard/backend-tests/runtime/`) calls the production
  pass on a real temporary root. It spawns real child processes with a working
  directory, absolute or relative argument, or executable inside a deployment.
  The executable case overrides `argv0`. The spec covers removal and keeping,
  removal after the user exits, unrelated entries, a directory made undeletable
  by a read-only subdirectory, and a failed process listing removing nothing.
  Each case must fail when its rule is disabled in a scratch edit.
- The e2e watcher journey (`npm run test:e2e -- e2e/runtime/production-watcher-updates.spec.ts`)
  plants two leftovers and one deployment held by a live `sleep` child before
  the watcher starts. After the first activation, the leftovers are gone, the
  held one stays, and the page stays served. After the child ends and the
  switch to C happens, the root holds only C's checkout, and no "Could not
  remove" line appears. The existing SIGTERM case still ends with an empty
  root.
- Continuity (story example 5): in the same backend spec, a real child
  Node HTTP server runs from the served deployment (script and working
  directory inside it) and holds an open streaming response to a client.
  While the pass removes the other deployments, the stream stays open and
  receives a later chunk, and a new request is answered. This is a proxy for
  the dashboard's revision stream. The difference cannot change the outcome:
  the pass only deletes directories nothing uses and signals no process, so a
  stream depends only on its serving process and directory. The case must
  fail when a scratch edit makes the pass ignore live users.
- Search for "Could not remove retired" and update or remove its readers for
  the new log wording.

Accepted proof on 2026-12-03:

- Eight backend cases passed in `production-deployment-cleanup.spec.ts` after
  the matcher correction and refactor. Ten isolated faults triggered the
  intended assertions. One additional scratch fault disabled the PID-to-CWD
  lookup and reproduced the deletion behind G1.
- Twenty-five Playwright cases passed under `caffeinate -s -i` across the
  update, policy, lifecycle and failure watcher specs. The update journey
  checked the first pass, the pass after C activated, and the shutdown pass.
  The policy cases moved to their own serial journey to keep the edited files
  within the file-size limit. Their existing observations still passed.
- Authored lint, the dashboard typecheck, and `git diff --check` passed.

## Concern evidence

Refinement was not needed: the plan has two slices with one outcome and one
proof loop each. No other slice-specific concern was found. The open
premise is bounded by early probe slice 1.

## Story obligations

### G1. Relative deployment arguments
Reported: slice 2 — "Acceptance removed a scratch deployment still used through a relative argument by a live Node child whose working directory was the deployment root's parent."
Story clause: "a deployment is in use while a live process's executable, arguments, or working directory lie inside it"
Disposition: proved by slice 2: `production-deployment-cleanup.spec.ts` preserves the relative-argument checkout until the child exits; the isolated replay of the original counterexample also passed.

## Execution complete

Product advice: no change. The watcher cleanup and the remaining interrupted
machine-document writes have independent ownership and proof.
