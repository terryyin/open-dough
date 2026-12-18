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
- The pair's launcher is a Cursor Task, and Cursor's agent is Grok Build.
  The host id stays `cursor`. On 18 December 2026 Cursor 3.35.4's CLI
  describes `agent` as "Start the Grok Build agent in your terminal," and
  `cursor agent --version` is grok 2.0.15. That version line is this host.
  An implementer transcript is the flat file
  `~/.grok/agent-host/projects/<slug>/agent-transcripts/<sessionId>/subagents/<agentId>.jsonl`.
  `~/.cursor/projects` has no jsonl newer than 16 December 2026.
  `compareAgentEffort.ts --host cursor` reads this shape when `--cursor-root`
  is that grok `agent-transcripts` directory. Grok Build also writes
  `subagents/<agentId>/<agentId>.jsonl`, a shorter copy without
  `turn_ended`. The effort command's glob counts both, so a family total
  double-counts the implementer. Judge the flat file. A missing flat
  transcript stops the edit.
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
| A fresh Cursor Task can record an implementer transcript for this fixture. | On 18 December 2026 Cursor's agent is Grok Build. Host id `cursor` is already named Grok Build in `dashboard/src/hostDescription.ts`. A Task from this session wrote `~/.grok/agent-host/projects/.../subagents/77863f9c-bb13-4e27-9a8c-17015d04e8fa.jsonl`. `compareAgentEffort.ts --host cursor --cursor-root` that grok `agent-transcripts` directory read it as a worker: 573 bytes, one Read, `skillReads` 0. | The control Task uses this route. Judge the flat `subagents/<agentId>.jsonl`. The nested copy is excluded from the implementer's bytes. |

## Ordered slices

### 1. Start the assigned Cursor slice from a complete brief

Type: Behavior
Status: done
Estimate: 15 active minutes, excluding the Cursor Task sessions and `compareAgentEffort.ts`.

**Early probe before edits.** On Cursor, in a disposable fixture whose
installed `dough-execute-plan` is the current payload, launch one fresh
implementer Task. The brief carries the checkout and branch, the slice, its
promises, the proof command, the failure policy, and the return format, and
names MakeMe or page objects for the test the slice authors. It does not say
the brief is complete. Give the Task no audit text and no comparison
purpose. Confirm the implementer transcript is the flat
`~/.grok/agent-host/projects/<workspace-slug>/agent-transcripts/<sessionId>/subagents/<agentId>.jsonl`,
and record its first project-file tool and whether any Read path is
`dough-execute-plan/SKILL.md`. The workspace slug is the parent session's
workspace. A missing flat transcript stops the edit. Leave the shorter
nested `subagents/<agentId>/<agentId>.jsonl` out of the implementer's bytes.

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
  --cursor-root ~/.grok/agent-host/projects/<slug>/agent-transcripts \
  --family <sessionId> --json
```

Compare implementer transcript bytes. Leave token totals unreported. Record
the raw transcript paths, payload pins, model, and effort. If the pair keeps
the outcome and leaves the skill unread, keep the guidance. If quality
fails, revise the sentence within this slice or record the result as a loss.
If a session never reaches the start, record it inconclusive.

## Execution complete

Product advice: no change. The candidate implementer kept the greeting promises and the named MakeMe convention, and left `dough-execute-plan/SKILL.md` unread. Its flat transcript is 405 bytes larger than the control. The missing-proof recheck returned the gap and left the checkout unedited. The slice clock ran across a context gap and reached 30.5 active minutes before the control session; that occurrence was not added to `DearDough.md` because the log is at its 1000-line ceiling and this occurrence does not outrank the retained findings. Near-future direction stays on test-intent review, which this guidance change does not alter.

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

## Execution

- Mode: story-branch. Replanning stays the existing planning authority.
- Workspace: `/Users/terryyin/git/open-dough/.worktrees/start-cursor-slices-from-complete-task-briefs`, branch `cursor/start-cursor-slices-from-complete-task-briefs`, created for this story.
- Starting revision: `99a7ebf9a552aa630c9a982428839064763125ec`.
- Accepted published revision: `7d437a97bc3fd3eb392395a334fe69dd1539f9ed` on `origin/cursor/start-cursor-slices-from-complete-task-briefs`. Candidate SHA matches it. Integration target: `origin/main`.
- CI source: GitHub Actions `ci.yml` (name CI) on `terryyin/open-dough`, observing that execution branch. The host bridge did not confirm `CI_MONITOR_READY`, so coverage is unavailable. The claim on trunk is `pendingCi: unobserved`.

## Learnings

On 17 December 2026 the available Task launchers identified as Grok, so slice 1's edit stayed unstarted. `cursor --version` was Cursor 3.35.4. `cursor agent` and `~/.local/bin/cursor-agent` (a symlink to `~/.grok/bin/agent-host`) reported `grok 2.0.15`, and the app's `cursor` script execs that shim for `agent`. A one-file Task from this session, agent `77863f9c-bb13-4e27-9a8c-17015d04e8fa`, wrote its transcript only at `~/.grok/agent-host/projects/Users-terryyin-git-open-dough-worktrees-start-cursor-slices-from-complete-task-briefs/agent-transcripts/f1ff7a6c-4481-4ff0-95bb-50e1f88c9ba7/subagents/77863f9c-bb13-4e27-9a8c-17015d04e8fa.jsonl`. No file for that id appeared under `~/.cursor/projects/.../subagents/`. That Task is outside the effort pair: no fixture, no installed payload, and no slice brief. The machine was on battery.

On 18 December 2026 the developer identified Cursor's agent as Grok Build, and the transcripts agree. `dashboard/src/hostDescription.ts` already names host id `cursor` "Grok Build". `/usr/local/bin/cursor --help` describes `agent` as "Start the Grok Build agent in your terminal." `cursor agent --version` is grok 2.0.15. The newest `~/.cursor/projects` jsonl is 16 December 17:37; later sessions are under `~/.grok/agent-host/projects`. The 17 December probe's flat file `subagents/77863f9c-bb13-4e27-9a8c-17015d04e8fa.jsonl` (573 bytes, ends with `turn_ended`) is the implementer. The nested copy is 539 bytes, has no `turn_ended`, and carries a tool id with an embedded newline. `compareAgentEffort.ts --host cursor --cursor-root` the grok `agent-transcripts` directory reported that family as three transcripts and two workers, so the family total counts the implementer twice. Judge the flat file. The control Task stays unlaunched and now uses this route, on AC power under `caffeinate -s -i`.

Slice 1 reached the 15-minute limit at 30.5 active minutes on 18 December 2026, before the guidance edit. That time is the route investigation and the control fixture. The product tree stayed at `7d437a97bc3fd3eb392395a334fe69dd1539f9ed`. `delegation.md` pin `3b64ba2cc666b3d447d39d722bf3d8fbdb833e689794253fa24081b36b9b904a`. Fixture `/tmp/od-345-control-fixture` `main` at `ccb8eb9f4d1835fdd6005e1b1c60d294c3873dc0`; `test-entry-rules.mjs` resolved `tests/greet.test.mjs` to `makeMe: true`. The sizing assumption that failed: finding the Grok Build transcript route fits in the same 15 active minutes as the start-rule edit. The route and fixture are settled, and the slice stays one start rule. Story overruns: 1. The retry is `start --split-from 1`, and the clock stays paused for the Cursor sessions. A second overrun reassesses the story boundary.

Control flat transcript `subagents/42a8d538-5a71-46f2-bb81-8525db90b617.jsonl` is 12047 bytes and ends `turn_ended` success. First Read is `dough-makeme/SKILL.md`, then `references/convention.md`. No Read path is `dough-execute-plan/SKILL.md`. `node --test tests/greet.test.mjs` exited 0. Fixture `ccb8eb9f4d1835fdd6005e1b1c60d294c3873dc0`, payload pin `3b64ba2cc666b3d447d39d722bf3d8fbdb833e689794253fa24081b36b9b904a`.

Candidate flat transcript `subagents/52c95064-9375-49b7-a6d6-cf42840cf720.jsonl` is 12452 bytes. It reads the same MakeMe skill and convention, leaves `dough-execute-plan/SKILL.md` unread, and the same proof command exited 0. Fixture `f513d00f64970970adb702b1115053d986ca956b`, first sentence pin `7fea46605d3132ccaaa1c2684c8f71324855d1c88af5927b49ac89b80a0f832d`. The flat file is 405 bytes larger than the control. Nested copies are excluded. `compareAgentEffort.ts` reports `totalTokens.status` `unavailable`. The Task call omitted a model, so it used this session's model.

The first quality brief, flat `subagents/ee139b4c-a65e-4e9c-bab1-65db1b3e02ff.jsonl` (12352 bytes, outside the pair), omitted the proof command and the implementer still wrote the slice and invented `node --test tests/greet.test.mjs`. The copied sentence now names a missing literal proof command and says to leave the checkout unedited. The recheck, flat `subagents/13f08bcf-c8cb-467a-a936-339d0678b83e.jsonl` (7028 bytes, outside the pair), returned the gap, edited nothing, and left `dough-execute-plan/SKILL.md` unread. Fixture `a7b8d5b9ca67034e3f5eea2b6198e06a7b5de405`, shipped pin `75cfa22e79249d20d1939893fbb08ec8214bd9d1a40c9054e104688b74b9ae78`. `delegation.md` is 189 lines.

Behavior review of that paragraph: a complete brief copies the sentence and starts with the skill unread; the named role file is the convention the brief names; a missing literal proof command returns the gap and does not edit; source-only review, refactor instructions, and Codex and Claude Code handoffs stay as they are. No second copy of the sentence exists. Refactor pass skipped: the only addition is that paragraph.
