---
id: SEED-367
status: active
planted: 2026-11-15
planted_during: Terry made 15 active minutes the single slice limit, with running commands, refactoring and CI repair excluded
trigger_when: selected from the product backlog
scope: two stories
---

# SEED-367 — Keep slices within their active time

Evidence: [long-running slice categories](../long-slice-categories.md) from
Claude Code and Codex executions in the 30 days to 2026-11-15.

<a id="wait-for-a-quiet-machine-before-load-sensitive-proof"></a>

### Wait for required conditions before load-sensitive proof

**Identity:** SEED-367#wait-for-a-quiet-machine-before-load-sensitive-proof
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/923-wait-for-required-conditions-before-load-sensitive-proof/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"8429ce9ac0e4cb8f338e67221ed76620dc92181c1aa7f1ada365634417517d67","plan":"e28ae6849c985b7d3c01e376239d24eb91f5b65dd859cb67424a4667f7faaab9"}}
```

**Goal.** A developer can see a story's special proof conditions before
choosing when and where to run it. If the conditions are unavailable, the
executor leaves the affected proof pending with a clear way to resume. This
avoids spending test runs and repair effort waiting for the machine.

**Scope.** When refinement or slice planning identifies a known condition
that matters to scheduling, flag it in the story's existing scope. Use the
slice's proof recipe to name the affected check, its required condition, and
how to tell whether it holds. The developer chooses the timing and host and
owns changes to the proof requirement. The executor uses the existing
pre-launch guidance to defer the affected check, retain its owner and resume
condition, and continue independent work. When only the check remains, hand
it back with the next eligible action. A deferral carries the open proof
obligation and any failure evidence under the
[failure policy](../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

One short change to the shared proof guidance owns this behavior. A Board
badge, structured tag, machine coordination, automatic waiting and retries,
and changing individual test suites' supported conditions are deferred.

**Key examples.**

- During planning, a local proof run is known to require AC power and no
  competing heavy workload. The developer can find that requirement before
  starting. If either condition is unavailable at the check, the executor
  records what is missing and resumes the check when both hold. It continues
  independent work and avoids repeated checks or repair dispatches to fill
  the wait.
- A timing proof requires one-minute load 30–50. A quiet or out-of-range run
  leaves that proof open. A failure is retained for bounded diagnosis, and
  a timeout inside the required range goes through the failure policy.
- A story's normal proof has no special scheduling condition. The developer
  uses the ordinary story and execution workflow.

**Evidence.** The [slice audit](../long-slice-categories.md#shared-categories-and-decisions)
records repeated attempts to find a valid power and load window in SEED-287.
[ODF-527](../../docs/maintainer/findings/ODF-527.md) records a completed change
waiting for natural load 30–50 in SEED-340. SEED-418 recorded seven near-limit
backend review cases timing out at load around 21 while branch CI passed
(`2d82175d5`). Those observations establish the cost of incompatible proof
conditions. The supported load and diagnosis of the seven cases remain open.
When comparable executions are available, use their run counts, repair-agent
cost and developer interventions to judge whether the guidance helps.
