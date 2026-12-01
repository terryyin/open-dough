# Wait for required conditions before load-sensitive proof

**Identity:** SEED-367#wait-for-a-quiet-machine-before-load-sensitive-proof

**Source:** [Wait for required conditions before load-sensitive proof](../../seeds/SEED-367-bounded-slice-active-time.md#wait-for-a-quiet-machine-before-load-sensitive-proof)

## Goal and scope

Give the developer advance notice of proof that needs a particular host or
workload, and leave an eligible next action when that proof has to wait. Use
the story's scope for the scheduling signal and the existing slice proof
recipe for the detailed condition and how to check it. The developer chooses
when and where to run and owns changes to the proof requirement.

Defer structured tags, Board badges, machine coordination, automated waiting
and retries, and any changes to a test's supported conditions. Keep the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
in force and link it in any delegation or repair handoff.

## Current decisions

- Reuse [Choose expensive proof before launch](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#choose-expensive-proof-before-launch).
  It already owns the host decision, deferral, and the record of the
  outstanding check, its owner, and its resume condition. Tighten that one
  section to connect the preparation signal and the execution decision.
- The developer can read the story before launch through its existing
  canonical-record link. Keep the condition separate from preparation
  readiness, as supported by
  [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#domain-concepts-and-relationships).
  A story can be ready to take while the host required by one check is
  unavailable. Use one shared runtime instruction per
  [ADR 0006, Write skills for executing agents](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md#decision).
- Record an exclusive machine only where the specific proof needs one.
  A load band or a power requirement belongs to the same proof recipe.

## Decisive premise

At `5523fb169`, an in-memory Node run used the shared
`readStoryState` and `recordStoryState` on the actual SEED-367 canonical
story with a sample proof note and an unknown `requiresExclusiveMachine`
property. Re-recording refinement preserved the prose, and the reader
included it in the review basis. The unknown property was absent from the
read result and removed from the replacement block. The Board's
[WorkSourceLinks](../../../dashboard/src/WorkSourceLinks.tsx) supplies links
to the canonical record and associated plan. The slice relies on published
prose at those destinations and claims no Board badge or change in runtime
start behavior.

## Ordered slices

### 1. Make a proof condition visible and resumable

Type: Behavior
Status: done
Estimate: 10 active minutes

Behavior: a known proof condition is relevant to scheduling. During
refinement or planning, the agent records it in the existing story scope
and identifies the specific proof and its condition in the proof recipe.
The developer can decide when to start. If the condition is unavailable
at the check, the executor keeps that proof pending, preserves any failure
evidence and repair obligation, and records the owner and next eligible
action. Independent work continues. When only the check remains, the
executor hands it back with that action. An ordinary story adds no
scheduling note.

Proof: apply the maintainer [behavior review](../../../.agents/skills/author-open-dough-skills/SKILL.md#behavior-review)
to the revised shared source with the three source examples. For the AC and
load example, follow preparation through the pre-launch decision and resume.
With prescribed load 30–50, observe that the agent would retain the
out-of-range result for diagnosis, keep the required verdict pending, and
apply the failure policy to an in-range timeout. With ordinary proof,
observe that there is no extra record or scheduling step. Check that the
guidance identifies where the developer reads the decision input and where
the executor records the next action. This is a guidance walk-through with
representative inputs. No long runner is needed to exercise this change.

Accepted proof: the maintainer behavior review walked all three examples
through the revised section and passed. `git diff --check` and
`npm run --silent lint -- --authored` exited 0. The refactor pass kept
"next condition" next to "next eligible action", so the four sibling
handoffs that return a deferral's owner and next condition stay aligned.
Learning: the paid native `delivery-evidence` cases `scheduling`, `consumers`
and review hash this file as input. Their recorded results now predate the
change. Rerunning them is manual and left to the developer.

## Execution complete

Product advice: no change. The delivered guidance matches the story's scope,
and the review found no correction or new product priority. Its value is
judged on the next story whose proof needs a specific host or load band.

## Local gate

Run `git diff --check` and the focused guidance review above. Apply the
post-change refactor review before publication. For any long macOS check
found necessary during execution, use a fully awake machine on AC under
`caffeinate -s -i` ([AGENTS.md](../../../AGENTS.md)).

## Plan concerns

Slice-plan refinement was unnecessary. The single slice has one proof
owner and changes one shared guidance section. No remaining slice-specific
concern was identified.
