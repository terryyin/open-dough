---
id: SEED-324
status: active
planted: 2026-11-12
planted_during: follow-up to SEED-314#speed-up-landed-ci-repeat-checks, whose remaining real journeys and two unowned checks of the same repeat scenario still reach the 30 s default above a load of about 33
trigger_when: Terry asked for this story at the top of the backlog on 2026-11-12
scope: story
---

# SEED-324 — Landed CI repeat checks pass under moderately high load

## Why this matters

The landed CI repeat and follow-up checks moved to kept state with one
receipt journey and pass under the natural load other work puts on the
machine. Their story closed; its record is recoverable as
`854a1ae30:.planning/seeds/SEED-324-landed-ci-repeat-checks-under-high-load.md#pass-landed-ci-repeat-checks-under-high-load`
with plan `854a1ae30:.planning/slice-plans/599-pass-landed-ci-repeat-checks-under-high-load/PLAN.md`.
This seed now holds its correction.

<a id="close-landed-ci-repeat-check-gaps"></a>

### Close the landed CI repeat checks' coverage gaps and tidy their support

**Identity:** SEED-324#close-landed-ci-repeat-check-gaps
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-324#close-landed-ci-repeat-check-gaps","dependencies":[{"supplier":{"identity":"SEED-332#answer-fake-gh-reads-in-process","href":"seeds/SEED-332-answer-fake-gh-in-process.md#answer-fake-gh-reads-in-process"},"implementation":"SEED-332 owns the shared fake-GitHub read transport and fixture/staging efficiency work. SEED-324 consumes its published interfaces and retains its own coverage/refactoring implementation and acceptance.","rationale":"Slice 3 repeatedly exhausted default budgets in shared fixture/history work. SEED-332 already owns that receiving repair and has composed this correction's offered history and lifetime changes. Parallel edits would duplicate an active repair; common design and reconciliation alone cannot establish the stable published supplier outcome and its proof.","condition":"SEED-332 completes and publishes its reusable fake-GitHub/fixture efficiency outcome with its required stability evidence and real native CLI controls intact. Integrating that outcome and proving this correction's own stage, race, kept-proof, ancestry and load observations remain SEED-324 work.","state":"satisfied","resolution":{"revision":"fe1d1b851247f7d0a5d726e7e575f0b9ab32a036","path":".planning/seeds/SEED-332-answer-fake-gh-in-process.md#answer-fake-gh-reads-in-process","summary":"SEED-332 completed its reusable default in-process fake-GitHub transport and fixture/staging efficiency outcome, with production transport unchanged and real native CLI PID/signal/replacement controls intact. Completed PLAN610 and linked proof at this recoverable revision retain controlled136/136 under measured53.22% totalCPU contention, admitted full2793+one expected opt-in skip, current group/native receiving85/85, repaired stream15/15 and exact CI9e4ace82/run43553974482/1 success; completionfe1d1b85/run43554534505/1 also succeeded. This outcome was accepted on origin/main atc5a700892faf556137e6b48c61f365a8742833a8. The supplier prerequisite is fulfilled. SEED-324 retains its own integration, stage/race/kept-proof/ancestry coverage, three-pass family and natural-load/25-second acceptance; those unfinished consumer promises are not claimed complete. Its distinct not-ready natural-load preparation reason remains unchanged.\nCondition satisfied: SEED-332 completes and publishes its reusable fake-GitHub/fixture efficiency outcome with its required stability evidence and real native CLI controls intact. Integrating that outcome and proving this correction's own stage, race, kept-proof, ancestry and load observations remain SEED-324 work.\nAccepted integration: c5a700892faf556137e6b48c61f365a8742833a8 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/607-close-landed-ci-repeat-check-gaps/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"7bc1cae3a5a4cae15ad52f0882b0a12db1afeab98f422fe572cc667d0fa36378","plan":"e269453bc80104abdb0e16d2f26c885db832108f7a731e43a0958c891c73f48e"}}
```

**Goal.** Maintainers can change automatic CI follow-up and its shared test
support with checks that catch the regressions lost when the
[high-load story](https://github.com/terryyin/open-dough/blob/854a1ae30/.planning/seeds/SEED-324-landed-ci-repeat-checks-under-high-load.md#pass-landed-ci-repeat-checks-under-high-load)
moved the checks to kept state. Each remaining support responsibility has one
owner.

**Scope.** Bounded retrospective correction of
Make landed CI repeat checks pass under moderately high load (`854a1ae30:.planning/seeds/SEED-324-landed-ci-repeat-checks-under-high-load.md#pass-landed-ci-repeat-checks-under-high-load`).
Its checks regain a dashboard check for a second dashboard's spend, a queued
repeat read as progress, and sideways scroll across the whole comparison on a
phone. A check ties the kept scope proof to what collection keeps. Rerun
answering, provider layering, the automatic-repeat spec and start-origin
preparation each get one owner. The ancestry check covers a later start-origin
revision naming the first revision as its parent. This correction preserves
existing product behavior. The selected checks still pass at natural one-minute
load 30–50 within the default timeouts. That load is the one-minute average from
other work when each run starts. The run's end load is recorded, not bounded.
**Approved scope extension (Terry, 2026-11-13 & 2026-11-19).** The correction
may optimize repeated immutable completion/claim-history reads in the existing
product history-read path, and under the
[Architectural North Star](../NORTH-STAR.md) and installed
[test boundary rule](../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary),
unfinished slices 3–8 should prove the missing stage, race, kept-proof and
ancestry behaviors in plain Node Vitest by exposing and calling strongly typed
`landed-ci` backend handlers directly (adding zero wrappers to `test-support`
and removing HTTP/`ciFollowUpScenario` `test-support` wrappers rather than
tidying them to survive load 30–50 HTTP server runs), while keeping the
surviving phone E2E journeys from slices 1–2 intact. The
[handler contract](../../Distribution/src/skills/dough-post-change-refactor/references/refactor-checks.md#design-production-code-for-testability) should let a unit test suite
exercise a stage with its own inputs and collaborators without arranging
other stages merely to call it.

Plan:
[607-close-landed-ci-repeat-check-gaps](../slice-plans/607-close-landed-ci-repeat-check-gaps/PLAN.md).

**Early return (Terry, 2026-11-14).** Preserve and integrate the partial result,
release this execution's agent, and return this story to the top of the product
backlog for a future execution. This is not story completion. Slices 1–2 are
delivered; slice 3 has retained implementation and isolated proof; slices 4–8
and the final acceptance remain unfinished. The compact plan and its linked
handoff retain current decisions, proof limits and the next operation; the
complete earlier record remains recoverable in Git.

**Supplier boundary.** SEED-332#answer-fake-gh-reads-in-process (philip-chan)
owns the shared fake-GitHub/fixture efficiency and stability work needed before
this correction resumes. This correction consumes its published interfaces and
keeps ownership of its stage coverage, race, kept-proof, ancestry and lifetime
refactoring checks. Its own three consecutive family passes and final two-worker
acceptance remain required. Final acceptance needs naturally occurring CPU load
with a one-minute average of 30–50 when each group run starts, and every case
must pass within 25 seconds.

**Load profile revision (Terry, 2026-11-29).** Terry delegated the threshold to
the preparing agent's recommendation. The 30–50 bound applies when each run
starts. The run's own end load is recorded but not bounded. A two-worker browser
run raised the load from 47.37 to 63.20, and another run ended at 26.41 when
other work finished. Neither end value says how much load the checks faced.

**Controlled-load decision (Terry, 2026-11-30).** For this execution's final
acceptance, supply temporary CPU load locally. The one-minute start range of
30–50 still applies to each two-worker group. Record the load source and
start/end measurements, use the default timeouts, and require every case to
pass within 25 seconds.

**Key examples.**

- A collecting dashboard has passed its ledger pre-check and is preparing run
  71. Another dashboard's writer saves an accepted request for that landing
  before preparation finishes. Collection sends no rerun and retains that
  request; bypassing either the ledger guard or collection's answer check
  must fail the dashboard check.
- On a 390 px phone, a settled comparison includes both attempts and their
  reference. A published-landing line that scrolls inside itself must fail
  the comparison check even when the three existing part checks pass.
- An accepted request's repeat is queued. Its phone card reads "CI rerun in
  progress" before the same journey reads the finished repeat's warning.
- Collection keeps run 63's case and file evidence, including a zero-duration
  file. The support builder's proof for the same facts equals that kept proof.
- A repository description's later revision names its first revision as a
  parent. Starting its origin preserves that declared ancestry. Moving the
  support owners preserves the existing receipt journey and stage checks.
