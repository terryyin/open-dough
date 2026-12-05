# Publish the exact candidate from a moved workspace

**Identity:** SEED-464#publish-the-exact-candidate-from-a-moved-workspace

**Source:** [Publish the exact candidate from a moved workspace](../../seeds/SEED-464-optimize-distribution-test-feedback.md#publish-the-exact-candidate-from-a-moved-workspace)

## Goal and scope

A maintained test fails when execution-increment publication pushes the
workspace's `HEAD` instead of the exact accepted candidate. Add one case to
`Distribution/tests/skills/dough-execute-plan/execution-increment-publication.test.mjs`,
composing its existing trunk, execution-branch and increment fixture. Product
code stays unchanged. No test support is added.

Provenance: Story Wrap Up's Intent Coverage check of
`SEED-464#remove-redundant-distribution-checks` at `f927c0a34`. That story's
slice 4 removed `publication.test.mjs` "a pending human edit and an unrelated
local commit do not block or change publication from a separate workspace",
whose tree assertion observed the test helper's exact-SHA push, not production.
The check confirmed the production path was never covered.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| Production publication from a workspace whose `HEAD` carries an unrelated commit on top of the candidate is observable, and the `HEAD` refspec fault changes the published tree. | Intent Coverage scratch witness at `f927c0a34`, Node 24.21.0, Homebrew Bash 5: a temporary case used the trunk, `exec/story` and increment fixture, detached the workspace with `unrelated.txt` committed on top of the candidate, and called `publishExecutionIncrement` (branch `exec/story`, `refs/heads/main`). Unfaulted, the remote tip equalled the candidate, the tree held `backlog`, `increment.txt` and `trunk.txt`, and publication was accepted. With `pushExactRef` in `publication-git.mjs` pushing `HEAD:${targetRef}`, the remote tip became the unrelated commit with `unrelated.txt` before production reported "remote did not accept the candidate". The 22 `publication*`, `execution-increment-publication*` and managed-delivery transport files stayed green under the fault. Reverted. |

## Ordered slices

### 1. Publication pushes the candidate, not the workspace HEAD

Type: Behavior
Status: planned

Behavior: the execution workspace is detached with an unrelated commit
(`unrelated.txt`) on top of the accepted candidate → `publishExecutionIncrement`
publishes `exec/story` to `refs/heads/main` → publication is accepted, the
remote tip equals the candidate, and its tree does not contain `unrelated.txt`.

Proof: focused run, then a scratch discrimination check. Change `pushExactRef`
to push `HEAD:${targetRef}`, observe the new case fail on the remote tip, then
revert.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/execution-increment-publication.test.mjs
```

Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) when the
selector enables it for the edited file. Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| Publication from a moved workspace pushes exactly the candidate | 1 | Focused run |
| The case fails when publication pushes `HEAD` | 1 | Scratch discrimination check |

## Plan review

Refinement was not needed: there is one slice, one changed test file and no
product change. This review found no remaining slice-specific concern.
