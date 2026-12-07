---
id: SEED-472
status: active
scope: one story
---

# SEED-472 — Restore the Distribution Node Tests deadline margin

<a id="ad-hoc-work"></a>

### Restore the Distribution Node Tests deadline margin

**Identity:** SEED-472#ad-hoc-work
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/994-restore-distribution-node-deadline/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"4ed0ee85b964dff7d6e5f2577d79e5f558b5534d62540d7774cce73ac093bac6","plan":"0b2bbedb227eb8857c9c3b0b71e2ed6c4390c8cb4dfd13312ff9d9d16cb4697a"}}
```

#### Goal

Developers publishing to main get a green "Distribution Node Tests" job on
slow GitHub runners instead of a run-deadline failure decided by runner speed.
The job sits at its 320 s test deadline: main failed on `b481e2d2d` and
`9f655ca86` and passed on `e89f498e3` about 1 s under the cutoff. Heavy
real-Git and CI-observer journey variants move to module-level proof, so the
group's summed file time falls while every behavior keeps its protection.

#### Scope

- Developer decision (Terry, 2026-12-07): a planned journey redesign across
  the heaviest Node-group families. The CI job layout and the 320 s deadline
  stay unchanged.
- Each real service interaction keeps one representative journey. A variant
  journey goes only after a module-level check of the same rule fails under a
  deliberate fault in that rule; a survivor that stays green keeps the
  journey. Both Claude and Cursor host routes keep at least one real
  delivery journey.
- Measure: summed `files[].durationMs` of the main CI per-file artifact
  (`distribution-node-file-1.json`), normalized by the ratio of files left
  untouched since the slow-runner baseline `e89f498e3` (1,226.0 s). Runner
  speed alone moves that sum by about 40% (861.0 s on `4dc992ccd`), so raw
  sums are not compared across runs.
- Target from the diagnosis: at least 120 s normalized summed saving, about
  30 s of step wall time at about four workers, or a 10% margin. The planned
  redesign reaches an estimated 40–70 s (about 4–5% margin); the remaining gap
  is the developer's decision at the plan's checkpoint.
- Out of scope: CI job split or rebalance, deadline raises, retries, the
  Distribution Shell group, and repairing the CI proof summary contract gap
  that stops the lead reader ranking this group.

#### Key examples

- The resume-ownership journey runs once for Claude and once for Cursor with
  the same real repository. The host owner-agreement unit check fails when
  Cursor's delivery owner diverges from its hook claim, so the Cursor copy of
  the journey goes and its Claude copy stays.
- A Trunk finish journey proves that a pending parent keeps the closure
  unresolved. The observer's excluded-revision cases and the completion-gate
  unit table own that rule, so the finish journey for it goes and the green
  and failure finish journeys stay.
- After a kept slice is published, that revision's CI per-file artifact shows
  the touched files' normalized summed time below the baseline, and the job
  stays green.

#### Evaluation

Each kept slice: its family's cases and local same-session time fall, the
survivor fault evidence is recorded, and its published revision's normalized
CI saving is recorded in the plan. Story: the cumulative normalized saving is
recorded against the 120 s target, and the job's test step ends inside the
deadline on main.
