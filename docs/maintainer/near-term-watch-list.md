# Near-term watch list

```json dough-feedback-review
{"schemaVersion":1,"reviewed":"2026-12-21","reviewAfter":"2026-12-27"}
```

Reviewed 2026-12-21 (Asia/Singapore): Open Dough, Pygardon and Lizard supplied
new entries; Doughnut's and Clipboard's logs are unchanged. Terry Talks
enables process retrospectives and has no canonical log; Mahjong's process
retrospective is off. The records-only completion watch starts with its first
verified use. No verified use met the start condition of the scope watch,
which remains unstarted.

<a id="records-only-completion-through-a-ci-adapter"></a>

## Records-only completion through a CI adapter

- **Evidence.** [ODF-600](findings/ODF-600.md): Pygardon repeatedly waited ten
  minutes, once an hour, for a verdict on a commit that its CI ignores.
- **Response.** SEED-010#settle-records-only-completion-through-a-ci-adapter,
  first shipped in `v0.3.123`. Pygardon declared its exclusion on 2026-12-18.
- **Watch start.** 2026-12-20, the
  [first successful use](findings/ODF-600.md#response-observation-2026-12-21).
  Review after 2026-12-27.
- **Observe.** Pygardon completion waits on a records-only tip: the receipt, its
  duration and whether it names an inherited source. A timeout on a commit with
  one parent on the same branch is recurrence. Record waits on merge commits and
  results from another branch separately, since the response excludes them.

<a id="scope-limits-and-required-restrictions"></a>

## Scope limits mistaken for required restrictions

- **Evidence.** Doughnut's [E2E story](https://github.com/nerds-odd-e/doughnut/blob/65193fefdfb9c024bd76cfa4f6cfd08ac43d40dd/.planning/seeds/SEED-015-concurrent-worktree-environments.md#L535)
  promised multiple specs, but the inherited single-spec gate survived until the
  [correction](https://github.com/nerds-odd-e/doughnut/commit/9d2cccbfefa7f8a88446a17139012470c564dd24).
  Pygardon's [no-broker-request clause](https://github.com/terryyin/pygardon/blob/769c482446d3b93df32730a332e34978c40d6fca/.planning/slice-plans/437-holding-protection-observation/PLAN.md#L211)
  remains qualified because the authorized round had independent safety concerns.
- **Response.** `30d29640c` requires an independent reason for a restriction in
  [planning](../../Distribution/src/skills/dough-story-refinement/references/planning.md#examples-and-constraints)
  and [execution](../../Distribution/src/skills/dough-execute-plan/references/execution-decisions.md#resolve-a-disputed-plan-restriction).
  It first shipped in `v0.3.75` on 2026-10-29. The prior review records the
  [walkthrough, adoption and five-source coverage](https://github.com/terryyin/open-dough/blob/5afe6fee8fe34322752e9e44911d72eb31dd4991/docs/maintainer/near-term-watch-list.md).
- **Watch start.** Pending first verified relevant use. Open Dough's
  [SEED-262 / DD-462](https://github.com/terryyin/open-dough/blob/220026a4e1b8409ffa81f50cd8e3130945ff8472/DearDough.md)
  used 0.3.91 and deleted the inherited helper as the story required. The plan
  leaves it unclear whether the helper signature was treated as a restriction.
- **Observe.** Record the execution and guidance revision, the restriction,
  its independent reason, and the decision and effect. A restriction justified
  by scope or inherited behavior alone is recurrence. Preserve justified safety,
  correctness and delivery guards. Review effects seven days after verified use.
- **2026-12-14 observation (qualified recurrence).** Open Dough plan 993
  (SEED-345#report-every-static-refusal-in-focused-proof, installed 0.3.122 at
  `0fb65c21a`) turned the story's scope limit "the commit hook and
  `--staged`/`--fix` modes keep their behavior" into "any change to
  `.githooks/pre-commit`" without an independent reason. The slice 2 refactor
  pass then left the extension list and typechecks duplicated in the hook and
  `scripts/lint.mjs`; deduplication would not have changed hook behavior. The
  effect was small: one pass of about 48k tokens with a comment-only edit. Recorded at
  [ODF-625](findings/ODF-625.md). Limit: the source records no Open Dough
  release for that slice, and whether the developer wanted the duplication
  removed is unknown.

<a id="admission-leaves-no-draft"></a>

## Admission leaves no draft in the checkout that admitted it

- **Evidence.** [ODF-634](findings/ODF-634.md): admission published drafts from
  a preparation worktree, stopped with `unexpected-branch`, and left the
  coordinator to compare and remove them. [ODF-479](findings/ODF-479.md):
  admission refused one worktree as both draft holder and owned workspace.
- **Response.**
  [SEED-010#leave-no-admitted-draft-behind](https://github.com/terryyin/open-dough/blob/fb3b44e3632bf2ae5ddbd08aa1b29ca8d248d9ff/.planning/seeds/SEED-010-learn-from-execution-retrospectives.md#leave-no-admitted-draft-behind),
  `f3a07a120` to `0e16e6996`. Unreleased after 0.3.125.
- **Watch start.** Pending the first release that contains the response.
- **Observe.** The next three admissions from a worktree that is not on the
  target branch: no coordinator removes drafts by hand, no result carries
  `unexpected-branch`, and no start is refused for naming one worktree in both
  roles. Record the result and that release at ODF-634 and ODF-479.
