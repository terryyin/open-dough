# Observe frontend tester startup timeouts

<a id="observe-frontend-tester-startup-timeouts"></a>

### Observe frontend tester startup timeouts

**Identity:** SEED-452#observe-frontend-tester-startup-timeouts

**Goal.** Maintainers can distinguish a frontend tester that times out after a successful WebSocket reconnect from one that never establishes a connection.

**Scope.** Reuse the [passive capture exercised on the SEED-324 story branch](https://github.com/terryyin/open-dough/commit/edc4fb1961d557517dc6de12611b9fc643bf5e5b). Enable it for the next five ordinary hosted frontend CI runs, with the ordinary selection, worker count, and timeouts. Stop at the first matching tester startup timeout or after five runs, whichever comes first, then remove the capture. Record socket status and the preparation result under the same tester and session identities, plus resource evidence if no connection succeeds. Capture no credentials or request bodies. Preserve the run and artifact links and document what the window established. Defer a repository Vitest patch until hosted evidence supports the mechanism.

**Key examples.** An initial upgrade fails, a replacement returns HTTP 101 under the same tester identity, and preparation still times out. That sequence matches the stale-waiter mechanism reproduced locally. Persistent upgrade failures without a later 101 call for a different diagnosis. Five runs without a matching failure end the observation window with the original cause unresolved.

**Provenance.** [Original failed job](https://github.com/terryyin/open-dough/actions/runs/46215278403/job/141197858192), [clean hosted capture](https://github.com/terryyin/open-dough/actions/runs/46217976769), and [retained SEED-324 diagnosis](https://github.com/terryyin/open-dough/blob/fe892c18d92a99bc32fda04bf286e2c5d4252048/.planning/slice-plans/607-close-landed-ci-repeat-check-gaps/diagnosis-frontend-orchestrator.md). This observation is independent of SEED-324's acceptance gates.
