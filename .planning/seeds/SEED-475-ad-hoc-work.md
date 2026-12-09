---
id: SEED-475
status: active
scope: one story
---

# SEED-475 — Speed up the slowest Distribution tests

<a id="ad-hoc-work"></a>

### Speed up the slowest Distribution tests

**Identity:** SEED-475#ad-hoc-work
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/995-speed-up-slowest-distribution-tests/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"c982f54d30cf891f894816ddf1154fdfdc76784902196259c016357d2a18a303","plan":"33466339faabc194428fccfe82fe879c3dc67e6b450b74262a9e75d56c01e4fc"}}
```

#### Goal

Developers running the Distribution tests wait less for the same protection.
The slowest 30% of its tests (826 of 2,752, each 588 ms or more locally) hold
92% of the suite's test time. Their shared avoidable costs go: Git questions
asked again for an answer already in hand, Apple's Git launcher consulted
on every call of a local run, and repository histories rebuilt by every
test process. Code and tests that protect nothing go with them.

#### Scope

- Developer request (Terry, 2026-12-09): optimize the slowest 30% of
  Distribution tests by case count through a systematic pass, find new
  approaches for the costs already recorded as slow in
  `.planning/TEST-OPTIMIZATION-CANDIDATES.md`, delete dead code including
  covered code that serves nothing, and reduce redundant coverage.
- Covers both Distribution CI groups: `distribution-node` (590 files, 2,661
  cases) and `distribution-shell` (91 checks).
- Every removed or narrowed test keeps its behavior protected by a named
  survivor that fails under a deliberate fault in the rule. A survivor that
  stays green keeps the test.
- A production change is in scope when it removes repeated work without
  changing an answer: the same Git question asked once instead of once per
  item.
- Measures: per-file summed time of the main CI artifacts
  (`distribution-node-file-1.json`, the `distribution-shell` test times),
  normalized by files a slice leaves untouched; locally, traced Git process
  counts and alternating before and after timing of the touched family.
- Out of scope: the CI job layout and deadlines, the local default of four
  runner jobs (a recorded decision bounding concurrency across worktrees),
  retries, paid native host runs, and the dashboard and end-to-end suites.
- The remaining cost after this pass is real child processes: a test process
  has a child alive for 87% of its wall time. Running the installed CLIs in
  process needs typed entry points per CLI and is a separate story.

#### Key examples

- The backlog tool checks whether a rebase is in progress. It asks Git for
  both rebase state directories in one process instead of two and gives the
  same answer for the merge and apply backends.
- Fifty-seven test processes describe the same one-revision published
  repository. The run builds it once; each process copies it and gets an
  independent repository with the same revisions.
- On macOS a local run's first `git` is Apple's launcher. The runner starts
  the developer-tool Git the launcher would run directly, a Git-heavy check
  finishes in about three quarters of the time, and a `git` placed earlier
  on `PATH` still wins.
