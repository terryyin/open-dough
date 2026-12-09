---
id: SEED-477
status: active
scope: one story
---

# SEED-477 — Speed up the slowest end-to-end tests

<a id="ad-hoc-work"></a>

### Speed up the slowest end-to-end tests

**Identity:** SEED-477#ad-hoc-work
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/996-speed-up-slowest-e2e-tests/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"8b27a0bbd40732ebe4c21078a61b9b11b4015515c70d9b301dcfd578b7119e1b","plan":"6f309e4e3f429d0949ae8b357e61909f0cff19e94ce54b55b2965a3ab35a0d48"}}
```

#### Goal

Developers waiting on the E2E Test group get the same protection sooner and
from fewer journeys. The group's 802 cases summed 5,329 s on CI and no spec
file holds more than 3% of that, so the time is in what every case repeats
and in journeys that prove a rule another test already proves. The slowest
30% (240 cases of 7.3 s or more) hold 2,756 s. Their shared setup gets
cheaper, their duplicated journeys go, and test support nothing reads goes
with them.

#### Scope

- Developer request (Terry, 2026-12-09): optimize the slowest 30% of E2E
  cases by case count through a systematic pass, find new approaches for the
  tests already marked slow (the `Accepted cost` comments and the live
  entries of `.planning/TEST-OPTIMIZATION-CANDIDATES.md` that reach this
  group), delete dead code including covered code that serves nothing, and
  reduce redundant coverage and the number of tests.
- Covers the `e2e/` group and the Dashboard Test Support it runs on
  (`dashboard/test-support/`). A shared support change also reaches the
  Dashboard Backend and Frontend groups, which keep passing.
- Every removed or narrowed journey keeps its behavior protected by a named
  survivor that fails under a deliberate fault in the rule. A survivor that
  stays green keeps the journey.
- A journey moves to Dashboard Frontend Test or Dashboard Backend Test only
  as the E2E placement rule (`e2e/README.md`) already directs; each
  feature keeps at least one real end-to-end journey for its critical wiring.
- Measures: per-case and per-step CI time from the published revision's
  `e2e` shard reports, normalized by cases a slice leaves untouched; locally,
  load-independent counts (servers and Cursor runners started, page round
  trips, cases) and comparisons made inside one run.
- Out of scope: the CI shard count and split, deadlines and timeouts,
  retries, product behavior, and paid native host runs.
- Families of the slowest 30% this pass does not reach stay recorded as live
  candidates.

#### Key examples

- A board journey that never touches Cursor starts its dashboard. The server
  finds an accepting stand-in at the runner's address and listens without
  starting a second Node process; a journey that reaches the Cursor protocol
  on a stand-in fails naming the request.
- Two launch journeys differ only in a detail a Dashboard Frontend case
  already proves with a controlled answer. A fault in that detail fails the
  frontend case, so one journey goes and the other keeps the real wiring.
- A page waits out a 15-second revision check with its clock paused. Page
  time passes in a few coarse steps instead of 61 fine ones, and the check is
  still reported at the page time it was asked.
