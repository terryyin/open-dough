---
id: SEED-010
status: active
planted: 2026-09-09
planted_during: Execution retrospective extraction follow-up
trigger_when: Improve empirical process control in Open Dough and selected client projects
scope: large
---

# SEED-010: Improve products and processes through observed outcomes

## Current context

Developers and maintainers use retrospectives and feedback maintenance to
connect observed problems to bounded responses and evaluate their effect after
release. The [archived research report](https://github.com/terryyin/open-dough/blob/1a1e22a0bc4f4e5231c9ad558f3fbd2b4fa16ac4/docs/maintainer/empirical-process-control-research.md)
includes the completed assessment of Doughnut's note-details disclosure.
Use [Maintain Feedback Cycle](../../.agents/skills/maintain-feedback-cycle/SKILL.md)
for combined project and shared maintenance or
[Collect Client Feedback](../../.agents/skills/collect-client-feedback/SKILL.md)
for shared maintenance alone. The
[response watch list](../../docs/maintainer/near-term-watch-list.md) tracks
outstanding observations.

The [execution retrospective](../../Distribution/src/skills/dough-execution-retrospective/SKILL.md)
and [project findings maintenance](../../Distribution/src/skills/dough-triage-project-findings/SKILL.md)
guidance own the delivered workflows. The broader feedback-loop proposal and
its decisions are recoverable from the
[original seed](https://github.com/terryyin/open-dough/blob/7cda80ffebcb3a190d1c71f80aec3e33b7e59f95/.planning/seeds/SEED-010-learn-from-execution-retrospectives.md).

## Separately pending lifecycle validation obligations

These obligations remain pending under the recorded release exceptions. This
section preserves their scope without creating another selected story or
assigning backlog priority. A future human selection can establish an
appropriate acceptance story.

- Retrospective findings remain useful and correctly attributed: local recording,
  recurrence without duplicate counting, qualified findings, project context,
  execution-release provenance, and preservation of adopted finding identities.
- Review selection and bounded logging behave as configured: independent process
  and product selection, preserved project preferences after update, bounded
  recording and replacement, and authorized product-to-backlog outcomes.
- Quick, planned, and oversized executions preserve attributable work and proof:
  entry authority, **Taken** handling, refactoring and delivery, remaining-work
  conversion, planless retrospective recovery, and ordinary planned recovery.
- Wrap-up closes supported execution contexts, handles absent retrospective
  advice, preserves active work and recoverability, and retires only disposable
  implementation direction.
- Planning and implementation guidance produces useful decisions: refinement and
  planning boundaries, cumulative design, whole-product correction and test
  review, simple domain rules, PFE reuse and changed assumptions, optional
  architectural thinking, and human resolution of conflicting direction.

Use representative native cases and justified reuse under
[ADR 0005](../../docs/adrs/0005-cross-tool-validation-accepted.md). Separate shared
integration proof from skill behavior; one tool's success does not prove another's.
Assess applicable evidence from 0.3.11 and ordinary released use before fresh
runs. Missing proof remains pending. Release exceptions do not mark these
obligations passed.

<a id="settle-the-frontend-spec-that-hung-in-ci"></a>

### Settle the frontend spec that hung in CI

**Identity:** SEED-010#settle-the-frontend-spec-that-hung-in-ci
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1011-settle-the-frontend-spec-that-hung-in-ci/PLAN.md","assessment":"not-ready","reasons":["Slice 1 still needs a natural hosted stall tied to a specific operation in case 2. The Linux stack capture identified only the deliberately blocked function.","Slice 2 needs a failing replay of that operation. CPU contention and a broken scroll reveal both produced verdicts for the sidebar."],"basis":{"document":"700b8d05eb9f951aa4e9d6b98173330f15ba8063762c8d7c950af2d076b4e307","plan":"41d03f34aabeacabe30ebce3ae7d1e80062913390649aa6fc4e8533dfa1dd88e"}}
```

**Disposition (2026-12-18).** The developer closed the queued repair with
the improved diagnostic probe enabled. The cause remains unknown. Revisit
the plan if the spec hangs again in CI.

**Goal.** Developers publishing to Open Dough get a verdict from
`recently-done-sessions-sidebar-three-lists-mount.spec.ts` before the
`dashboard-frontend` deadline. A real sidebar regression still fails CI
with a message that identifies the failing case.

**Scope.** Use the next natural hosted hang's “Held at the deadline” output
to reproduce and prove what stopped the spec in run 49513321089, then repair
that cause. Preserve the three native Chromium cases and their assertions.
No speculative repair, retries, longer timeouts or hosted repeat campaign.
The [plan](../slice-plans/1011-settle-the-frontend-spec-that-hung-in-ci/PLAN.md)
keeps the evidence and examples. Long local macOS checks need an awake
machine on AC power.

<a id="read-ci-logs-through-a-current-github-cli"></a>

### Read failed CI logs through a current GitHub CLI

**Identity:** SEED-010#read-ci-logs-through-a-current-github-cli
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1025-read-ci-logs-through-a-current-github-cli/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"5bd37865807db94e4a5229763f6dc7a024674b0f7e901f01e426b684b9ba9db9","plan":"ecf63bba2c89a2e66d3ee14a4625e2a4dcebe4bf622ae4ef9c46c8446c2b4b20"}}
```

**Goal:** When a GitHub Actions job fails, the agent repairing it reads the
failing assertion through the installed CI diagnostic, whichever supported
GitHub CLI version the machine has.

**Evidence.** [ODF-633](../../docs/maintainer/findings/ODF-633.md). Two
executions on 2026-12-20 got only “gh failed” for logs that held the failing
assertions, and each worked out its own way to fetch them. Reproduced on
2026-12-21: version 2.108.0 refuses a log that contains terminal escape
sequences unless `--allow-escape-sequences` is passed, and version 2.76.2
rejects that flag. Everyone who updates the CLI meets this on a failing job with
coloured output.

**Scope.** The installed CI diagnostic’s job-log read returns the log whether
the CLI refuses terminal escape sequences by default (2.108.0) or does not know
`--allow-escape-sequences` (2.76.2). The agent reads the excerpt and failure
inventory without escape sequences, as the diagnostic already prints them.

When the CLI still exits with a failure the diagnostic does not handle, the
report says what can be said safely in place of “gh failed”: a named cause for a
refusal it recognises, otherwise the CLI’s exit status and GitHub’s HTTP status
when GitHub had answered. The report keeps withholding what the CLI printed,
because that text can carry tokens and private paths; the diagnostic’s tests
guard this today.

Reads other than job logs keep their present requests. A machine’s choice of
CLI, and which CLI an already running request owner resolved, stay as they are.
Which failure lines the diagnostic recognises in a log it has read stays as it
is: Vitest’s lines are [ODF-570](../../docs/maintainer/findings/ODF-570.md),
open and unqueued.

**Key examples.**

- CLI 2.108.0, run 50565268200 attempt 1 of this repository, whose four failed
  jobs have coloured logs: every job’s entry carries its excerpt, none reports
  its log unavailable, and job 156024717224 lists
  `FAIL: e2e/sessions/agent-launch-session-state-pace.spec.ts:117`.
- CLI 2.76.2, the same attempt: the same result.
- A log without escape sequences, either CLI: one request, as today.
- The CLI exits 1 for a reason the diagnostic does not recognise, after GitHub
  answered 200: the job’s entry reports the log as unavailable with that exit
  status and HTTP status, and nothing the CLI printed.

Observed 2026-12-21 with `gh api --include` on job 156024717075: 2.108.0
printed GitHub’s 200 head, then exited 1 with “the response contains terminal
escape sequences; pass --allow-escape-sequences to output it anyway”, and
returned the whole log with the flag. 2.76.2 returned the whole log without the
flag and exited 1 with “unknown flag” when given it. Through the diagnostic,
2.108.0 gave all four jobs “gh failed”. 2.76.2 read all four, and for
`dashboard-frontend` job 156024717075 it listed no failure and its excerpt
began below the assertion at `machine-session-stream-fallback.spec.ts` line 56,
which is the ODF-570 gap.

**Evaluation.** In the next three failed CI runs repaired on a machine with CLI
2.108.0 or later, the first diagnostic call reads every failed job’s log, and no
execution fetches a log by hand because the CLI refused it. Record the result
and the first release that contains the response at ODF-633.

<a id="admit-the-goal-forms-seeds-use"></a>

### Admit a story whose Goal is written in a form its seeds already use

**Identity:** SEED-010#admit-the-goal-forms-seeds-use
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1023-admit-the-goal-forms-seeds-use/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"0cde84a99292d51d65b89de255ba24c64d93f650963bcb627b0e838f80a9536b","plan":"338954ca86e55e771646bb4c7418fdab7a40a97011d4824be6c24ac348883ca6"}}
```

**Goal:** An agent that drafts a story in the form of its project's existing
seeds gets it admitted, or is told the exact form admission needs.

**Evidence.** [ODF-480](../../docs/maintainer/findings/ODF-480.md). Admission
reads the Goal only from a line that starts with `**Goal:**`. Pygardon's seeds
write `**Goal.**`, and an Open Dough seed used a `#### Goal` heading. Two
executions in two projects were refused with “no recorded Goal”, edited the
field and renewed the readiness assessment. Decision (Terry, 2026-12-21): queue
a response.

**Scope.** The shared reader of a story's Goal, which admission and the
Dashboard both use, reads the four forms found in Open Dough, Pygardon and
Doughnut seeds on 2026-12-21: `**Goal:**`, `**Goal.**`, either of them as a
list item, and a `Goal` heading inside the story's section with the text in
the paragraph below it. The Dashboard then shows the Goal of a story written
in any of them. When a story has no Goal in a form the reader knows, the
refusal names the form to write, `**Goal:** <text>`. Planning and refinement
guidance keeps writing `**Goal:**`, and existing seeds stay as written. A
seed-level `## Goal` outside the story's section is no story's Goal.

**Key examples.**

- `**Goal.** Show retry intervals.` followed by a blank line and
  `**Scope.** …`: admitted, and the Goal is “Show retry intervals.”
- A `#### Goal` heading, a blank line, then a two-line paragraph: admitted
  with that paragraph as the Goal.
- `- **Goal.** The owner learns …` with an indented second line: admitted with
  both lines as the Goal.
- `**Goal:** Text`: read as today.
- A story with `**Purpose:** Text` and no Goal: refused with “has no recorded
  Goal; write it as `**Goal:** <text>` in the story's section”.

**Evaluation.** Over the next month, no execution in Open Dough or a client
records an admission refused for the form of its Goal. Record the result and the
first release that contains the response at ODF-480.

<a id="leave-no-admitted-draft-behind"></a>

### Leave no draft behind in the checkout that admitted it

**Identity:** SEED-010#leave-no-admitted-draft-behind
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Goal:** After an agent admits drafted work from the worktree it was given,
that worktree holds no leftover copy of the published seed and plan, and the
agent needs no second worktree to start.

**Evidence.** [ODF-634](../../docs/maintainer/findings/ODF-634.md) and
[ODF-479](../../docs/maintainer/findings/ODF-479.md). In Open Dough, admission
published the drafts from a preparation worktree and then stopped its cleanup
with `unexpected-branch`, because that checkout was not on the target branch;
the coordinator compared and removed the drafts by hand. In Pygardon, admission
refused one worktree as both the draft holder and the owned workspace, and the
second worktree it forced left the draft stranded the same way. Decision (Terry,
2026-12-21): queue a response.

**Scope.** Admission of drafted work when the checkout that holds the drafts is
a worktree on another branch. The published seed and plan are withdrawn from
that checkout when they match what was published, and kept with a clear report
when they differ. Whether one worktree may serve as both draft holder and owned
workspace is decided in refinement. Admission from a default checkout on the
target branch keeps its present behavior.

**Key examples.**

- Drafts in a preparation worktree, identical to the published files: after the
  Take, that worktree is clean and the result reports the withdrawal.
- A draft that differs from the published file: it stays, and the result names
  it.
- An agent placed in one named worktree that holds the draft: it starts
  execution without a hand-made second worktree, or the refusal says what to
  supply instead.

**Evaluation.** In the next three admissions from a preparation worktree, no
coordinator removes drafts by hand and no result carries `unexpected-branch`.
Record the result and the first release that contains the response at ODF-634
and ODF-479.
