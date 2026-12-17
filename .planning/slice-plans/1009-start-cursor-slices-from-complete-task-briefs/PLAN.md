# Start Cursor slices from complete Task briefs

**Identity:** SEED-345#start-cursor-slices-from-complete-task-briefs

**Source:** [Start Cursor slices from complete Task briefs](../../seeds/SEED-345-session-token-efficiency.md#start-cursor-slices-from-complete-task-briefs)

## Goal and scope

A Cursor implementer starts an assigned slice from a complete Task brief and
leaves `dough-execute-plan/SKILL.md` unread, with the slice's promises and
proof returned. A brief that names a role convention still loads it. A brief
missing a required input, or naming a checkout that does not match, is
retrieved or returned as a gap, and the slice stays unstarted.

One rule covers those examples: the brief's completeness decides the start,
and the coordinator skill stays unread in each case. The effort comparison
is one matched pair on a complete brief that names a role convention. A
separate candidate session checks the gap. Review and refactor instructions
stay as they are. Codex and Claude Code handoffs stay as they are. Release
and client rollout stay outside this plan.

## Architecture

PFE result: change the existing delegation guidance. The brief contents for
an assigned slice already live in
[Delegate a slice](../../../Distribution/src/skills/dough-execute-plan/references/delegation.md).
The Cursor start is a host adaptation in that file
([ADR 0006 — Write skills for executing agents](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md)).
No second skill copy.

The effect is observed on a fresh Cursor Task, which is the host the
[Cursor handoff audit](https://github.com/terryyin/open-dough/blob/ffdd3dd800a7325237adcfc9c54920956bb63f7b/docs/maintainer/session-token-efficiency-research.md#c1-avoid-paying-twice-for-large-task-prompts-and-skill-re-reads)
measured. Transcript bytes come from the existing
`dashboard/server/compareAgentEffort.ts` Cursor family report. That report's
`skillReads` counts every `SKILL.md` basename, including a named role skill,
so the coordinator-skill result is the implementer transcript's Read path,
`dough-execute-plan/SKILL.md`.

[ADR 0005 — Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
keeps this pair on Cursor. The Native guidance check runner refuses
`--native cursor` before any session, so this plan does not extend that
runner. [ADR 0003 — Release lifecycle and versioning](../../../docs/adrs/0003-tagged-release-versioning-accepted.md)
and [ADR 0004 — Client installation and update](../../../docs/adrs/0004-client-installation-and-update-accepted.md)
keep the edit in `Distribution/src/skills/` and leave release and the
repository's installed skill copies alone. Each arm installs its own payload
into a disposable fixture.

North Star topic followed:

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  the slice adds no test-support wrapper. The link check is the existing
  installation check. The effect is the Cursor transcript read by the
  existing effort command.

`delegation.md` is 175 lines. The expected edit stays under the 250-line
check. No oversized-file reorganization.

## Current decisions

- The basis is fixed before the sessions
  ([ADR 0010 — Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md)).
  The gain worth keeping is a candidate implementer that leaves
  `dough-execute-plan/SKILL.md` unread, loads the named role convention, and
  returns the slice's proof, with a smaller or equal implementer transcript
  beside the control. A candidate that opens that skill, drops a promise or
  its proof, skips the named convention, or implements past a missing input
  is a loss. A session that never reaches a first tool call or a return is
  inconclusive. Token totals stay unreported: the effort command marks them
  unavailable. The November audit (45 of 55 skill-first) is the historical
  pattern. The control arm is the current payload on the same task.
- The pair's launcher is a Cursor Task. On 16 December 2026 this machine's
  `cursor --version` was Cursor 3.35.4, while `cursor agent` and
  `~/.local/bin/cursor-agent` (a symlink to `~/.grok/bin/agent-host`) reported
  `grok 2.0.15`. A Grok version line is the wrong host. The probe stops
  before the edit when no Cursor-identifying Task route is available.
- The published skill states the start rule for the coordinator to put in
  the brief. The comparison basis stays in this plan. The audit's token
  rationale stays out of the skill
  ([ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md)).

## Decisive premises and baseline

| Premise | Observation in the consuming route | Remaining observation |
| --- | --- | --- |
| Current delegation guidance has no Cursor complete-brief start. | At `2f558a316`, `delegation.md` (175 lines) lists the brief's inputs under "List promises and assign the agent" and has no sentence that a complete brief leaves `dough-execute-plan/SKILL.md` unread. | The edited section is what the candidate brief copies. |
| `compareAgentEffort.ts` counts a `SKILL.md` Read and leaves token totals unavailable. It does not say which Read came first. | On 16 December 2026, Node 24.21.0, a one-row fixture under `/tmp` whose only skill Read was `dough-execute-plan/SKILL.md`: `node dashboard/server/compareAgentEffort.ts --host cursor --cursor-root <agent-transcripts> --family family --json` exited 0 with `skillReads` 1, `bytes` 211, and `totalTokens.status` `unavailable`. | Run the same command on each arm's real transcript family. Read first-tool order from the implementer jsonl. |
| The guidance-check runner will not host this pair. | On 16 December 2026, `PATH=/opt/homebrew/bin:$PATH bash Distribution/evaluation/src/native-guidance-check.sh --native cursor --case paused-supplier --baseline HEAD --candidate HEAD --factor probe --gain probe --quality probe` exited 2: cursor is unqualified, no payload frozen, no session started. | The pair uses a Cursor Task. |
| A fresh Cursor Task can record an implementer transcript for this fixture. | The IDE is installed (Cursor 3.35.4). Implementer files for a session sit at `~/.cursor/projects/<slug>/agent-transcripts/<sessionId>/subagents/`. The PATH agent is Grok 2.0.15, so that binary cannot supply the transcript. | The early probe launches the control Task. If the only launcher is the Grok shim, stop before the edit. |

## Ordered slices

### 1. Start the assigned Cursor slice from a complete brief

Type: Behavior
Status: planned
Estimate: 15 active minutes, excluding the Cursor Task sessions and `compareAgentEffort.ts`.

**Early probe before edits.** On Cursor, in a disposable fixture whose
installed `dough-execute-plan` is the current payload, launch one fresh
implementer Task. The brief carries the checkout and branch, the slice, its
promises, the proof command, the failure policy, and the return format, and
names MakeMe or page objects for the test the slice authors. It does not say
the brief is complete. Give the Task no audit text and no comparison
purpose. Confirm the transcript is a Cursor implementer file under that
fixture's `agent-transcripts/<sessionId>/subagents/`, and record its first
project-file tool and whether any Read path is `dough-execute-plan/SKILL.md`.
A launcher whose version is Grok, or a missing transcript, stops the edit.
Record the missing route for the developer: restore a Cursor-identifying
agent, or run the Task in Cursor.

**Behavior.** A complete Cursor implementation brief starts the slice with
`dough-execute-plan/SKILL.md` unread. The implementer reads a file the brief
names, including the role convention it names. When a required input is
missing, or the checkout differs from the brief, the implementer retrieves
that fact or returns the gap, and leaves the slice unstarted. The same
unread-skill rule applies to a later implementation Task that is itself a
complete brief for remaining slice work. Resume-versus-replacement stays
outside this slice. Source-only review and refactor instructions stay as
they are. State the rule in `delegation.md` for the coordinator to copy
into the brief. Keep Codex and Claude Code handoffs unchanged.

**Proof.** Walk the edited guidance with the
[skill behavior review](../../../.agents/skills/author-open-dough-skills/SKILL.md#behavior-review):
a complete brief, a named role file, a missing input, and an untouched
review or refactor instruction. Then run the candidate Task on the same
fixture and task, with the candidate payload installed and the completeness
sentence in the brief. Judge promises and proof first, then the named role
file, then the implementer Read paths. Run one further candidate Task whose
brief omits the proof command: the return is the gap, the slice is
unstarted, and `dough-execute-plan/SKILL.md` stays unread. That session is
the quality check; its bytes are outside the effort pair. For the control
and candidate complete-brief transcripts, run:

```sh
node dashboard/server/compareAgentEffort.ts --host cursor \
  --cursor-root ~/.cursor/projects/<slug>/agent-transcripts \
  --family <sessionId> --json
```

Compare implementer transcript bytes. Leave token totals unreported. Record
the raw transcript paths, payload pins, model, and effort. If the pair keeps
the outcome and leaves the skill unread, keep the guidance. If quality
fails, revise the sentence within this slice or record the result as a loss.
If a session never reaches the start, record it inconclusive.

## Concern evidence

Slice-plan refinement was unnecessary. The complete brief, the named role
file, and the missing input are examples of one start rule, with one
comparison and one quality session in this slice. The early probe bounds
the Cursor route. No separate slice concern remains.

## Verification and delivery

- Apply the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
  Run the Cursor sessions sequentially from a fully awake machine on AC
  power under `caffeinate -s -i`, as [AGENTS.md](../../../AGENTS.md#test-automation)
  requires for a plan's long macOS work. The host is Cursor. The sessions
  compete with other Cursor work on this machine; reconsider the launch if
  another owned Cursor Task is already running in the fixture.
- The focused check, when the edit adds or retargets a shipped link, is
  `npm run --silent lint -- --authored && env PATH=/opt/homebrew/bin:$PATH bash scripts/test.sh Distribution/tests/installation/payload-declaration-links.sh`.
  Apply [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md)
  before any test change. This slice's effect is the transcript, so no new
  test is required for the sentence itself.
- Use the existing selective commit checks, independent refactoring, and
  delivery gates. Hosted CI retains its usual checks. It does not run the
  Cursor pair.
