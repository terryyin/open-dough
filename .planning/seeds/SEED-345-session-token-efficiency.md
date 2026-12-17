---
id: SEED-345
status: active
planted: 2026-11-14
planted_during: Terry Yin requested Codex, Cursor and Claude Code token-efficiency audits and retention of their reconciled findings
trigger_when: Terry selects an efficiency story for refinement
scope: thirteen stories
---

# SEED-345 — Improve session token efficiency across Open Dough projects

## Why this matters

Developers relying on Open Dough agents should get the same verified results
with fewer model requests, less repeated context and fewer manual rescues.
The [cross-host session token efficiency report](https://github.com/terryyin/open-dough/blob/ffdd3dd800a7325237adcfc9c54920956bb63f7b/docs/maintainer/session-token-efficiency-research.md)
retains the measurements, examples and evidence limits. Compare results and
total coordinator and worker effort on comparable work, following
[Open Dough's definition of improvement](../../docs/adrs/0010-definition-of-improvement-accepted.md).

## Alternatives and decision

The order weighs measured share of execution cost first, then confidence in
the saving, then delivery and proof risk; a story that changes carried
context runs as a measured trial, which contains that risk. Execution carried
90% of list-price cost in the
[2026-11-15 re-measurement](https://github.com/terryyin/open-dough/blob/ffdd3dd800a7325237adcfc9c54920956bb63f7b/docs/maintainer/session-token-efficiency-research.md#2026-11-15-re-measurement). Shared stories name the
host whose evidence leads; a host adaptation stays inside the shared story
unless only one host shows the mechanism. Keep the existing proof and approval
boundaries in each story. Stories that change how much context an agent
carries are measured trials: a change that loses judgment or proof is no gain.

Effort bands are relative. Small means one scoped host workflow. Medium means
a shared workflow with a representative host comparison. They carry no time
commitment.

### November 18–19 Codex execution baseline

Using the November 19 Usage snapshot at 08:42 Singapore time, the audit
compared the last ten eligible Codex Plan Execution tasks at November 18
17:52 with the last ten at November 19 07:54. Four tasks appear in both
windows. The rolling median rose from 2.51M to 13.42M and the mean from 5.60M
to 10.68M index units per task. In the preceding week, 22 of 63 GPT-6.1 Sol
`xhigh` executions had already exceeded 13M. Task mix matters when choosing
a comparison.

GPT-6.1 Sol and GPT-6.2 Sol at standard speed weight a cached input token at
0.05, fresh input at 1 and output at 5. Use the same versioned rate card for
both arms of each comparison. The largest execution in the later window was
Open Dough `SEED-379#keep-own-branch-session-results-for-review`, Codex session
`01a1ef2f-03bc-7f72-b131-aa967975fa9f`. Its retained coordinator and worker
traces supply the examples below. Token figures come from
`dashboard/server/compareAgentEffort.ts`.

## Proposed stories in initial priority order

Each trial is judged with `dashboard/server/compareAgentEffort.ts`.

<a id="start-cursor-slices-from-complete-task-briefs"></a>

### Start Cursor slices from complete Task briefs

**Identity:** SEED-345#start-cursor-slices-from-complete-task-briefs
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1009-start-cursor-slices-from-complete-task-briefs/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"748d10a823608527bdfdaefbc00d8d39be34d4f10da7cfaadc5652e58edea5a4","plan":"add54d0eb331e600880bbae1887cb776877656fa9b2f4395db312da584b3d061"}}
```

**Goal**

A developer running an Open Dough slice on Cursor gets that slice's promised
result when the delegated implementer starts from a complete Task brief and
leaves the coordinator skill unread. In the
[Cursor handoff audit](https://github.com/terryyin/open-dough/blob/ffdd3dd800a7325237adcfc9c54920956bb63f7b/docs/maintainer/session-token-efficiency-research.md#c1-avoid-paying-twice-for-large-task-prompts-and-skill-re-reads),
45 of 55 Cursor implementers opened `dough-execute-plan/SKILL.md` as the first
tool after a Task that already carried the checkout, the slice, its promises,
proof, the failure policy and the return format. None of 136 Claude Code
implementation subagents did. Cursor retains no per-request usage, so this
trial compares first-tool distribution and transcript size.

**Scope**

- On Cursor, a Task that implements an assigned slice from a complete brief
  starts that slice with the coordinator skill unread. A complete brief
  already carries that slice's delegation inputs: execution checkout and
  branch, the slice and its promises, proof, the failure policy, and the
  return format, and it says the brief is complete for that start. A later
  implementation Task that is itself a complete brief for remaining slice
  work follows the same start. Whether to resume an existing writer or issue
  that later Task stays outside this story.
- The implementer still reads a file the brief names for a required input,
  and still loads a role convention the brief names when the slice needs it:
  test-entry selection, MakeMe, or page objects. Startup orientation stays in
  the brief. The coordinator skill entry is left unread.
- When a required input is missing from the brief, or the checkout no longer
  matches what the brief states, the implementer retrieves that fact or
  reports the gap, and leaves the slice unstarted until the brief is whole.
  The brief keeps every required example and promise.
- The shared delegation contract stays one source, with this Cursor start as
  its host adaptation
  ([ADR 0006 — Write skills for executing agents](../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md)).
  Codex and Claude Code handoffs stay as they are. The comparison basis stays
  in this story and its plan; the published skill carries the start rule, not
  the audit.
- The edit is in the shipped Execute Plan guidance
  ([ADR 0003 — Release lifecycle and versioning](../../docs/adrs/0003-tagged-release-versioning-accepted.md)).
  Release and client rollout stay outside this story
  ([ADR 0004 — Client installation and update](../../docs/adrs/0004-client-installation-and-update-accepted.md)).
- Proof, acceptance, and independent review stay as they are. A source-only
  review keeps its own inputs. A refactor pass still reads the refactor
  skill. Repeated dynamic-tool discovery, todo and git-status cadence, and
  cold re-delegation versus resume stay outside this story.
- Evaluation, fixed before the observed run
  ([ADR 0010 — Definition of improvement](../../docs/adrs/0010-definition-of-improvement-accepted.md),
  [ADR 0005 — Native validation and A/B testing](../../docs/adrs/0005-cross-tool-validation-accepted.md)):
  one matched Cursor pair on the same slice task, model, and effort. One arm
  is the current payload; the other is the candidate. Judge the slice's
  promises and proof first, including a named role convention and a reported
  gap. Then compare whether the implementer's first project-file read is
  `dough-execute-plan/SKILL.md`, and compare implementer transcript size. The
  November audit (45 of 55 skill-first; subagent transcripts commonly two to
  four times the parent coordinator) records the historical pattern. The
  control arm is the current payload, because guidance has changed since that
  window. A pair that keeps the outcome and leaves the skill entry unread is
  the predicted gain. A pair that loses a promise, its proof, a named role
  convention, or a gap report is a loss. A session that never reaches the
  slice start is inconclusive. Report no token price.

**Key examples**

1. A Cursor coordinator delegates a slice whose brief already carries the
   checkout and branch, the slice, its promises, the proof commands, the
   failure policy, and the return format, and says the brief is complete.
   The implementer starts the slice. Its first project-file read is the
   slice's source or a role file the brief names. The return covers the
   slice's promises and proof. `dough-execute-plan/SKILL.md` stays unread.
2. That brief names MakeMe or page objects because the slice authors those
   tests. The implementer loads the named convention and applies it, and the
   coordinator skill stays unread.
3. The brief omits a proof command the slice requires, or the checkout
   branch differs from the one the brief names. The implementer retrieves
   that fact or returns the gap. The slice stays unstarted while the brief
   is missing that input. The coordinator skill stays unread.
4. A source-only review and a refactor pass on the same slice keep the reads
   they have today. The comparison judges the implementation Task.

## Ordering and scope reduction

Each story stands alone. The other candidates from this seed are delivered or
dropped. This remaining story is the Cursor handoff. Use
the delivered [records-only and already-traced rule](../../Distribution/src/skills/dough-execute-plan/references/deliver-the-change.md)
for eligible reviews; the audit supplies no evidence for a broader review
exemption. The Pygardon ticket monitor's heartbeat context is a project
automation outside this seed.

## Open decisions

This trial runs on Cursor. Its control arm is a matched pair against the
current payload; the November audit is the historical pattern. Claude Code
shows no coordinator-skill re-read to expand into.
